package com.clonair.back.reservation;

import com.clonair.back.TestcontainersConfiguration;
import com.clonair.back.image.Image;
import com.clonair.back.image.ImageRepository;
import com.clonair.back.location.Location;
import com.clonair.back.property.Property;
import com.clonair.back.property.PropertyRepository;
import com.clonair.back.security.jwt.JwtService;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import com.clonair.back.user.UserRepository;
import tools.jackson.databind.JsonNode;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;

/** Reservas por HTTP con MySQL: reglas, errores, concurrencia y borrados. */
@AutoConfigureTestRestTemplate
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
class ReservationIntegrationTest {

    private static final String RESERVATIONS = "/v1/api/reservation";
    private static final LocalDate START = LocalDate.now().plusDays(20);

    @Autowired private TestRestTemplate restTemplate;
    @Autowired private UserRepository userRepository;
    @Autowired private PropertyRepository propertyRepository;
    @Autowired private ImageRepository imageRepository;
    @Autowired private ReservationRepository reservationRepository;
    @Autowired private JwtService jwtService;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private TransactionTemplate transactionTemplate;

    private User owner;
    private User guest;
    private Property property;

    @BeforeEach
    void setUp() {
        // HttpURLConnection en JDK 17 no permite leer un 401 de un POST en modo streaming.
        restTemplate.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());
        owner = createUser(Role.OWNER);
        guest = createUser(Role.USER);
        property = createProperty(owner);
    }

    @Test
    void create_whenDatesAreFree_returns201WithTheTotal() {
        ResponseEntity<JsonNode> response = reserve(guest, START, START.plusDays(3));

        assertThat(response.getStatusCode().value()).isEqualTo(201);
        JsonNode body = response.getBody();
        assertThat(body.path("nights").asInt()).isEqualTo(3);
        assertThat(body.path("nightlyPrice").decimalValue()).isEqualByComparingTo("120.5");
        assertThat(body.path("total").decimalValue()).isEqualByComparingTo("361.5");
        assertThat(body.path("status").asString()).isEqualTo("CONFIRMED");
        assertThat(body.path("cancellable").asBoolean()).isTrue();
        assertThat(jdbcTemplate.queryForMap("""
                select cast(check_in as char) check_in, cast(check_out as char) check_out, guest_id, total
                from reservation where id = ?""", body.path("id").asString()))
                .containsEntry("check_in", START.toString())
                .containsEntry("check_out", START.plusDays(3).toString())
                .containsEntry("guest_id", guest.getId())
                .containsEntry("total", new BigDecimal("361.50"));
    }

    /** Ya hay una reserva de START a START + 5. */
    @ParameterizedTest(name = "de {0} a {1} → {2}")
    @CsvSource({"0, 5, 409", "1, 4, 409", "-1, 6, 409", "-2, 1, 409", "4, 8, 409", "-3, 0, 201", "5, 7, 201"})
    void create_whenAnotherReservationExists_rejectsOnlyOverlaps(int from, int to, int expectedStatus) {
        assertThat(reserve(guest, START, START.plusDays(5)).getStatusCode().value()).isEqualTo(201);

        ResponseEntity<JsonNode> response =
                reserve(createUser(Role.USER), START.plusDays(from), START.plusDays(to));

        assertThat(response.getStatusCode().value()).isEqualTo(expectedStatus);
        if (expectedStatus == 409) {
            assertProblem(response, 409);
        }
    }

    @Test
    void create_whenAnotherPropertyIsTaken_returns201() {
        reserve(guest, START, START.plusDays(2));

        assertThat(reserve(guest, createProperty(owner).getId(), START, START.plusDays(2), 1)
                .getStatusCode().value()).isEqualTo(201);
    }

    /**
     * El test retiene la fila de la propiedad hasta que los dos pedidos están esperando: los dos llegan
     * a la comprobación a la vez. Falla si se quita el bloqueo o si algo lee la base antes de tomarlo.
     */
    @Test
    void create_whenTwoRequestsRace_confirmsOnlyOne() {
        User rival = createUser(Role.USER);

        List<CompletableFuture<Integer>> requests = transactionTemplate.execute(transaction -> {
            jdbcTemplate.queryForObject("select id from property where id = ? for update",
                    String.class, property.getId());
            List<CompletableFuture<Integer>> sent = Stream.of(guest, rival)
                    .map(user -> CompletableFuture.supplyAsync(() ->
                            reserve(user, START, START.plusDays(2)).getStatusCode().value()))
                    .toList();
            pause(1500);
            assertThat(sent).noneMatch(CompletableFuture::isDone);
            return sent;
        });

        assertThat(requests).extracting(CompletableFuture::join).containsExactlyInAnyOrder(201, 409);
        assertThat(count("property_id = ?", property.getId())).isOne();
    }

    /** El borrado queda sin confirmar hasta que la reserva espera por la fila del huésped. */
    @Test
    void create_whenTheGuestIsDeletedMeanwhile_returns401() {
        CompletableFuture<ResponseEntity<JsonNode>> request = transactionTemplate.execute(transaction -> {
            jdbcTemplate.update("delete from user where id = ?", guest.getId());
            CompletableFuture<ResponseEntity<JsonNode>> sent =
                    CompletableFuture.supplyAsync(() -> reserve(guest, START, START.plusDays(2)));
            pause(1500);
            assertThat(sent).isNotDone();
            return sent;
        });

        assertProblem(request.join(), 401);
        assertThat(count("property_id = ?", property.getId())).isZero();
    }

    static Stream<Arguments> invalidRequests() {
        String in = START.toString();
        String out = START.plusDays(2).toString();
        return Stream.of(
                Arguments.of("checkIn", "2020-01-01", "checkIn", "no puede ser una fecha pasada"),
                Arguments.of("checkIn", START.plusYears(2).toString(), "checkIn", "admite hasta 365 días de anticipación"),
                Arguments.of("checkIn", "2026-13-45", "checkIn", "no tiene un formato válido"),
                Arguments.of("checkIn", null, "checkIn", "es obligatorio"),
                Arguments.of("checkOut", in, "checkOut", "debe ser posterior a la llegada"),
                Arguments.of("checkOut", START.plusDays(31).toString(), "checkOut", "admite hasta 30 noches"),
                Arguments.of("checkOut", null, "checkOut", "es obligatorio"),
                Arguments.of("guests", 0, "guests", "debe ser mayor a 0"),
                Arguments.of("guests", 4, "guests", "admite hasta 3"),
                Arguments.of("guests", "dos", "guests", "no tiene un formato válido"),
                Arguments.of("guests", 1.9, "guests", "no tiene un formato válido"),
                Arguments.of("guests", 99_999_999_999L, "guests", "no tiene un formato válido"),
                Arguments.of("guests", null, "guests", "es obligatorio"),
                Arguments.of("propertyId", " ", "propertyId", "es obligatorio"));
    }

    @ParameterizedTest(name = "{0} = {1} → {3}")
    @MethodSource("invalidRequests")
    void create_whenAFieldIsInvalid_returns400WithItsMessage(String field, Object value, String errorField, String message) {
        Map<String, Object> body = body(property.getId(), START, START.plusDays(2), 3);
        body.put(field, value);

        ResponseEntity<JsonNode> response = exchange(HttpMethod.POST, RESERVATIONS, guest, body);

        assertProblem(response, 400);
        assertThat(response.getBody().path("errors").path(errorField).asString()).isEqualTo(message);
        assertThat(count("property_id = ?", property.getId())).isZero();
    }

    @Test
    void create_whenAnonymous_returns401() {
        assertProblem(reserve(null, START, START.plusDays(2)), 401);
    }

    @Test
    void create_whenAdminOrOwnProperty_returns403() {
        assertProblem(reserve(createUser(Role.ADMIN), START, START.plusDays(2)), 403);
        assertProblem(reserve(owner, START, START.plusDays(2)), 403);
    }

    @Test
    void create_whenPropertyIsMissingOrInactive_returns404() {
        assertProblem(reserve(guest, "missing", START, START.plusDays(2), 1), 404);
        deactivate(property);
        assertProblem(reserve(guest, START, START.plusDays(2)), 404);
    }

    @Test
    void create_whenPropertyHasNoOwner_returns404() {
        Property orphan = createProperty(null);

        assertProblem(reserve(guest, orphan.getId(), START, START.plusDays(2), 1), 404);

        // El catálogo no admite propiedades sin dueño: quedaría roto para los demás tests.
        propertyRepository.delete(orphan);
    }

    @Test
    void getMine_returnsOnlyOwnTripsSortedWithTheirProperty() {
        Image first = createImage(property);
        Image second = createImage(property);
        String cover = first.getId().compareTo(second.getId()) < 0 ? first.getId() : second.getId();
        String later = reserve(guest, START.plusDays(5), START.plusDays(6)).getBody().path("id").asString();
        String sooner = reserve(guest, START, START.plusDays(2)).getBody().path("id").asString();
        reserve(createUser(Role.USER), START.plusDays(8), START.plusDays(9));
        property.setValue(999);
        propertyRepository.save(property);
        deactivate(property);

        JsonNode trips = exchange(HttpMethod.GET, RESERVATIONS + "/mine", guest, null).getBody();

        assertThat(trips).extracting(trip -> trip.path("id").asString()).containsExactly(sooner, later);
        JsonNode trip = trips.get(0);
        assertThat(trip.path("propertyId").asString()).isEqualTo(property.getId());
        assertThat(trip.path("propertyTitle").asString()).isEqualTo("Reservable");
        assertThat(trip.path("city").asString()).isEqualTo("Salta");
        assertThat(trip.path("country").asString()).isEqualTo("Argentina");
        assertThat(trip.path("imageId").asString()).isEqualTo(cover);
        assertThat(trip.path("propertyActive").asBoolean()).isFalse();
        assertThat(trip.path("checkIn").asString()).isEqualTo(START.toString());
        // El precio posterior no cambia lo reservado.
        assertThat(trip.path("total").decimalValue()).isEqualByComparingTo("241");
        assertThat(trips.toString()).doesNotContain(owner.getUsername(), guest.getUsername());
    }

    @Test
    void getMine_showsTheFirstUploadedPhotoAsCover() {
        // El orden de subida es el inverso al de los ids, y la del id más bajo es anterior a la columna.
        List<Image> byId = Stream.generate(() -> createImage(property)).limit(3)
                .sorted(Comparator.comparing(Image::getId)).toList();
        setPosition(byId.get(1), 1);
        setPosition(byId.get(2), 0);
        reserve(guest, START, START.plusDays(2));

        JsonNode trips = exchange(HttpMethod.GET, RESERVATIONS + "/mine", guest, null).getBody();

        assertThat(trips.get(0).path("imageId").asString()).isEqualTo(byId.get(2).getId());
    }

    @Test
    void getMine_whenThereAreNoTrips_returnsAnEmptyList() {
        ResponseEntity<JsonNode> response = exchange(HttpMethod.GET, RESERVATIONS + "/mine", guest, null);

        assertThat(response.getStatusCode().value()).isEqualTo(200);
        assertThat(response.getBody()).isEmpty();
    }

    @Test
    void cancel_whenRepeated_returns204KeepsTheRowAndFreesTheDates() {
        String id = reserve(guest, START, START.plusDays(2)).getBody().path("id").asString();

        assertThat(cancel(guest, id).getStatusCode().value()).isEqualTo(204);
        assertThat(cancel(guest, id).getStatusCode().value()).isEqualTo(204);

        assertThat(count("id = ? and status = 'CANCELLED'", id)).isOne();
        assertThat(reservedDates(null)).isEmpty();
        assertThat(reserve(createUser(Role.USER), START, START.plusDays(2)).getStatusCode().value()).isEqualTo(201);
    }

    @Test
    void cancel_whenItIsNotAllowed_returnsTheReasonAndKeepsTheTrip() {
        String future = reserve(guest, START, START.plusDays(2)).getBody().path("id").asString();
        String started = store(guest, property, LocalDate.now().minusDays(5), LocalDate.now().plusDays(2));

        assertProblem(cancel(null, future), 401);
        assertProblem(cancel(createUser(Role.USER), future), 403);
        assertProblem(cancel(owner, future), 403);
        assertProblem(cancel(guest, "missing"), 404);
        assertProblem(cancel(guest, started), 409);

        assertThat(count("guest_id = ? and status = 'CONFIRMED'", guest.getId())).isEqualTo(2);
    }

    @Test
    void reservedDates_whenAnonymous_listsOnlyDatesOfUnfinishedReservations() {
        LocalDate ongoing = LocalDate.now().minusDays(3);
        store(guest, property, LocalDate.now().minusDays(20), LocalDate.now().minusDays(10));
        store(guest, property, ongoing, ongoing.plusDays(6));
        reserve(guest, START, START.plusDays(2));

        JsonNode dates = reservedDates(null);

        assertThat(dates).hasSize(2);
        // Los campos son exactamente estos: nada del huésped ni de la reserva.
        assertThat(dates.toString()).isEqualTo(
                "[{\"checkIn\":\"%s\",\"checkOut\":\"%s\"},{\"checkIn\":\"%s\",\"checkOut\":\"%s\"}]"
                        .formatted(ongoing, ongoing.plusDays(6), START, START.plusDays(2)));
    }

    @Test
    void reservedDates_whenPropertyIsInactive_areVisibleOnlyToItsOwnerAndAdmin() {
        deactivate(property);
        String path = "/v1/api/property/" + property.getId() + "/reserved-dates";

        assertProblem(exchange(HttpMethod.GET, path, null, null), 404);
        assertProblem(exchange(HttpMethod.GET, path, guest, null), 404);
        assertThat(exchange(HttpMethod.GET, path, owner, null).getStatusCode().value()).isEqualTo(200);
        assertThat(exchange(HttpMethod.GET, path, createUser(Role.ADMIN), null).getStatusCode().value()).isEqualTo(200);
        assertProblem(exchange(HttpMethod.GET, "/v1/api/property/missing/reserved-dates", null, null), 404);
    }

    @Test
    void deleteProperty_whenItHasReservations_deletesOnlyThose() {
        Property other = createProperty(owner);
        reserve(guest, START, START.plusDays(2));
        reserve(guest, other.getId(), START, START.plusDays(2), 1);

        assertThat(exchange(HttpMethod.DELETE, "/v1/api/property/" + property.getId(), owner, null)
                .getStatusCode().value()).isEqualTo(204);

        assertThat(count("property_id = ?", property.getId())).isZero();
        assertThat(count("property_id = ?", other.getId())).isOne();
        assertThat(userRepository.existsById(guest.getId())).isTrue();
    }

    @Test
    void deleteUser_whenGuest_deletesTheirTripsAndKeepsTheProperty() {
        User otherGuest = createUser(Role.USER);
        reserve(guest, START, START.plusDays(2));
        reserve(otherGuest, START.plusDays(2), START.plusDays(4));

        assertThat(deleteUser(guest).getStatusCode().value()).isEqualTo(204);

        assertThat(count("guest_id = ?", guest.getId())).isZero();
        assertThat(count("guest_id = ?", otherGuest.getId())).isOne();
        assertThat(propertyRepository.existsById(property.getId())).isTrue();
    }

    @Test
    void deleteUser_whenOwnerWithReceivedAndOwnTrips_deletesBothAndKeepsTheRest() {
        Property foreign = createProperty(createUser(Role.OWNER));
        reserve(guest, START, START.plusDays(2));
        reserve(owner, foreign.getId(), START, START.plusDays(2), 1);
        reserve(guest, foreign.getId(), START.plusDays(2), START.plusDays(4), 1);

        assertThat(deleteUser(owner).getStatusCode().value()).isEqualTo(204);

        assertThat(count("property_id = ?", property.getId())).isZero();
        assertThat(count("guest_id = ?", owner.getId())).isZero();
        assertThat(count("property_id = ? and guest_id = ?", foreign.getId(), guest.getId())).isOne();
        assertThat(userRepository.existsById(guest.getId())).isTrue();
        assertThat(propertyRepository.existsById(foreign.getId())).isTrue();
    }

    private ResponseEntity<JsonNode> reserve(User user, LocalDate checkIn, LocalDate checkOut) {
        return reserve(user, property.getId(), checkIn, checkOut, 1);
    }

    private ResponseEntity<JsonNode> reserve(User user, String propertyId, LocalDate checkIn, LocalDate checkOut, int guests) {
        return exchange(HttpMethod.POST, RESERVATIONS, user, body(propertyId, checkIn, checkOut, guests));
    }

    private ResponseEntity<JsonNode> cancel(User user, String id) {
        return exchange(HttpMethod.DELETE, RESERVATIONS + "/" + id, user, null);
    }

    private ResponseEntity<JsonNode> deleteUser(User user) {
        return exchange(HttpMethod.DELETE, "/v1/api/user/" + user.getId(), createUser(Role.ADMIN), null);
    }

    private JsonNode reservedDates(User user) {
        ResponseEntity<JsonNode> response = exchange(HttpMethod.GET,
                "/v1/api/property/" + property.getId() + "/reserved-dates", user, null);
        assertThat(response.getStatusCode().value()).isEqualTo(200);
        return response.getBody();
    }

    private ResponseEntity<JsonNode> exchange(HttpMethod method, String path, User user, Object body) {
        HttpHeaders headers = new HttpHeaders();
        if (user != null) {
            headers.setBearerAuth(jwtService.getToken(user));
        }
        return restTemplate.exchange(path, method, new HttpEntity<>(body, headers), JsonNode.class);
    }

    private static Map<String, Object> body(String propertyId, LocalDate checkIn, LocalDate checkOut, int guests) {
        Map<String, Object> body = new HashMap<>();
        body.put("propertyId", propertyId);
        body.put("checkIn", checkIn);
        body.put("checkOut", checkOut);
        body.put("guests", guests);
        return body;
    }

    private static void assertProblem(ResponseEntity<JsonNode> response, int status) {
        assertThat(response.getStatusCode().value()).isEqualTo(status);
        assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(response.getBody().path("status").asInt()).isEqualTo(status);
    }

    private static void pause(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private Integer count(String where, Object... args) {
        return jdbcTemplate.queryForObject("select count(*) from reservation where " + where, Integer.class, args);
    }

    private void deactivate(Property target) {
        jdbcTemplate.update("update property set active = false where id = ?", target.getId());
    }

    /** Guarda sin pasar por la API, que no acepta llegadas pasadas. */
    private String store(User user, Property target, LocalDate checkIn, LocalDate checkOut) {
        Reservation reservation = new Reservation();
        reservation.setGuest(user);
        reservation.setProperty(target);
        reservation.setCheckIn(checkIn);
        reservation.setCheckOut(checkOut);
        reservation.setGuests(1);
        reservation.setNightlyPrice(BigDecimal.TEN);
        reservation.setTotal(BigDecimal.TEN);
        reservation.setStatus(ReservationStatus.CONFIRMED);
        reservation.setCreatedAt(Instant.now());
        return reservationRepository.save(reservation).getId();
    }

    private Property createProperty(User user) {
        Location location = new Location();
        location.setCity("Salta");
        location.setCountry("Argentina");
        Property created = new Property();
        created.setTitle("Reservable");
        created.setActive(true);
        created.setUser(user);
        created.setLocation(location);
        created.setBed(3);
        created.setValue(120.5);
        created.setImages(List.of());
        return propertyRepository.save(created);
    }

    private Image createImage(Property target) {
        Image image = new Image();
        image.setName("test.jpg");
        image.setMime("image/jpeg");
        image.setContent(new byte[]{1, 2, 3});
        image.setProperty(target);
        return imageRepository.save(image);
    }

    private void setPosition(Image image, int position) {
        image.setPosition(position);
        imageRepository.save(image);
    }

    private User createUser(Role role) {
        return userRepository.save(User.builder()
                .username(UUID.randomUUID() + "@reservation.test")
                .password("sin-login").firstname("Reservation").lastname("Test").role(role).build());
    }
}
