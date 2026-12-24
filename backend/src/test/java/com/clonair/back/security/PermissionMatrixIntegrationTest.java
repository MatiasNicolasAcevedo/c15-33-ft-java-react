package com.clonair.back.security;

import com.clonair.back.TestcontainersConfiguration;
import com.clonair.back.image.Image;
import com.clonair.back.image.ImageRepository;
import com.clonair.back.property.Property;
import com.clonair.back.property.PropertyRepository;
import com.clonair.back.reservation.Reservation;
import com.clonair.back.reservation.ReservationRepository;
import com.clonair.back.reservation.ReservationStatus;
import com.clonair.back.security.jwt.JwtService;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import com.clonair.back.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Matriz de permisos de docs/ARCHITECTURE.md, rol por endpoint y por HTTP.
 * Un endpoint nuevo hace fallar el test hasta que se agrega su fila acá y en el documento.
 */
@AutoConfigureTestRestTemplate
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
class PermissionMatrixIntegrationTest {

    /** SELF es el OWNER dueño del recurso pedido, o el huésped de la reserva; OWNER es otro. */
    private enum Caller { ANONYMOUS, USER, OWNER, SELF, ADMIN }

    private enum Body { NONE, EMPTY_JSON, PROPERTY_FORM, IMAGE_FORM, RESERVATION_JSON, PROFILE_JSON }

    /** Un código esperado por cada Caller, en orden. */
    private record Rule(Body body, int... statuses) { }

    // Registro y login responden 400 porque el cuerpo va vacío: pasaron la seguridad.
    private static final Map<String, Rule> MATRIX = Map.ofEntries(
            Map.entry("POST /v1/api/auth/register", new Rule(Body.EMPTY_JSON, 400, 400, 400, 400, 400)),
            Map.entry("POST /v1/api/auth/login", new Rule(Body.EMPTY_JSON, 400, 400, 400, 400, 400)),
            Map.entry("GET /v1/api/property", new Rule(Body.NONE, 200, 200, 200, 200, 200)),
            Map.entry("GET /v1/api/property/{id}", new Rule(Body.NONE, 200, 200, 200, 200, 200)),
            Map.entry("GET /v1/api/property/user/{id}", new Rule(Body.NONE, 200, 200, 200, 200, 200)),
            Map.entry("GET /v1/api/property/{id}/reserved-dates", new Rule(Body.NONE, 200, 200, 200, 200, 200)),
            Map.entry("POST /v1/api/reservation", new Rule(Body.RESERVATION_JSON, 401, 201, 201, 403, 403)),
            Map.entry("GET /v1/api/reservation/mine", new Rule(Body.NONE, 401, 200, 200, 200, 403)),
            Map.entry("DELETE /v1/api/reservation/{id}", new Rule(Body.NONE, 401, 403, 403, 204, 403)),
            Map.entry("POST /v1/api/property", new Rule(Body.PROPERTY_FORM, 401, 403, 201, 201, 403)),
            Map.entry("PUT /v1/api/property/{id}", new Rule(Body.PROPERTY_FORM, 401, 403, 403, 200, 403)),
            Map.entry("DELETE /v1/api/property/{id}", new Rule(Body.NONE, 401, 403, 403, 204, 204)),
            Map.entry("GET /v1/api/img/{id}", new Rule(Body.NONE, 200, 200, 200, 200, 200)),
            Map.entry("GET /v1/api/img/{id}/url", new Rule(Body.NONE, 200, 200, 200, 200, 200)),
            Map.entry("PUT /v1/api/img/{id}", new Rule(Body.IMAGE_FORM, 401, 403, 403, 204, 403)),
            Map.entry("DELETE /v1/api/img/{id}", new Rule(Body.NONE, 401, 403, 403, 204, 403)),
            Map.entry("GET /v1/api/user", new Rule(Body.NONE, 401, 403, 403, 403, 200)),
            Map.entry("GET /v1/api/user/{id}", new Rule(Body.NONE, 401, 403, 403, 200, 200)),
            Map.entry("GET /v1/api/user/username/{username}", new Rule(Body.NONE, 401, 403, 403, 200, 200)),
            Map.entry("PUT /v1/api/user/{id}", new Rule(Body.PROFILE_JSON, 401, 403, 403, 200, 403)),
            Map.entry("DELETE /v1/api/user/{id}", new Rule(Body.NONE, 401, 403, 403, 403, 204)));

    /** Despacho de errores del contenedor, no un recurso: lo cubre ProblemErrorControllerTest. */
    private static final Set<String> NOT_RESOURCES = Set.of("ANY /error");

    @Autowired private TestRestTemplate restTemplate;
    @Autowired private UserRepository userRepository;
    @Autowired private PropertyRepository propertyRepository;
    @Autowired private ImageRepository imageRepository;
    @Autowired private ReservationRepository reservationRepository;
    @Autowired private JwtService jwtService;
    @Autowired @Qualifier("requestMappingHandlerMapping") private RequestMappingHandlerMapping mappings;

    @BeforeEach
    void configureHttpClient() {
        // HttpURLConnection en JDK 17 no permite leer un 401 de un POST en modo streaming.
        restTemplate.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());
    }

    @Test
    void matrix_coversEveryEndpointOfTheApi() {
        Set<String> endpoints = mappings.getHandlerMethods().entrySet().stream()
                .filter(entry -> entry.getValue().getBeanType().getPackageName().startsWith("com.clonair.back"))
                .flatMap(entry -> describe(entry.getKey()))
                .filter(endpoint -> !NOT_RESOURCES.contains(endpoint))
                .collect(Collectors.toCollection(TreeSet::new));

        assertThat(endpoints).containsExactlyInAnyOrderElementsOf(MATRIX.keySet());
    }

    static Stream<Arguments> cases() {
        return MATRIX.entrySet().stream().sorted(Map.Entry.comparingByKey())
                .flatMap(entry -> Stream.of(Caller.values()).map(caller -> Arguments.of(
                        entry.getKey(), caller, entry.getValue().statuses()[caller.ordinal()])));
    }

    @ParameterizedTest(name = "{0} · {1} → {2}")
    @MethodSource("cases")
    void endpoint_respondsAccordingToRole(String endpoint, Caller caller, int expectedStatus) {
        User owner = createUser(Role.OWNER);
        Property property = createProperty(owner);
        Image image = createImage(property);
        String[] methodAndPath = endpoint.split(" ");
        String id = methodAndPath[1].startsWith("/v1/api/img") ? image.getId()
                : methodAndPath[1].matches("/v1/api/(user|property/user)/.*") ? owner.getId()
                : methodAndPath[1].equals("/v1/api/reservation/{id}") ? createReservation(owner).getId()
                : property.getId();
        String path = methodAndPath[1].replace("{id}", id).replace("{username}", owner.getUsername());

        ResponseEntity<byte[]> response = restTemplate.exchange(path, HttpMethod.valueOf(methodAndPath[0]),
                request(MATRIX.get(endpoint).body(), caller, owner, property), byte[].class);

        assertThat(response.getStatusCode().value()).isEqualTo(expectedStatus);
    }

    @Test
    void deleteProperty_whenAdmin_keepsItsOwner() {
        User owner = createUser(Role.OWNER);
        Property deleted = createProperty(owner);
        Property kept = createProperty(owner);

        ResponseEntity<String> response = restTemplate.exchange("/v1/api/property/" + deleted.getId(),
                HttpMethod.DELETE, request(Body.NONE, Caller.ADMIN, owner), String.class);

        assertThat(response.getStatusCode().value()).isEqualTo(204);
        assertThat(propertyRepository.existsById(deleted.getId())).isFalse();
        assertThat(propertyRepository.existsById(kept.getId())).isTrue();
        assertThat(userRepository.existsById(owner.getId())).isTrue();
    }

    @Test
    void deleteProperty_whenUser_keepsProperty() {
        User owner = createUser(Role.OWNER);
        Property property = createProperty(owner);

        ResponseEntity<String> response = restTemplate.exchange("/v1/api/property/" + property.getId(),
                HttpMethod.DELETE, request(Body.NONE, Caller.USER, owner), String.class);

        assertThat(response.getStatusCode().value()).isEqualTo(403);
        assertThat(propertyRepository.existsById(property.getId())).isTrue();
    }

    private static Stream<String> describe(RequestMappingInfo mapping) {
        List<String> methods = mapping.getMethodsCondition().getMethods().stream().map(Enum::name).toList();
        return mapping.getPatternValues().stream().flatMap(path ->
                (methods.isEmpty() ? List.of("ANY") : methods).stream().map(method -> method + " " + path));
    }

    private HttpEntity<Object> request(Body body, Caller caller, User owner) {
        return request(body, caller, owner, null);
    }

    private HttpEntity<Object> request(Body body, Caller caller, User owner, Property property) {
        HttpHeaders headers = new HttpHeaders();
        if (caller != Caller.ANONYMOUS) {
            User user = caller == Caller.SELF ? owner : createUser(Role.valueOf(caller.name()));
            headers.setBearerAuth(jwtService.getToken(user));
        }
        if (body == Body.EMPTY_JSON) {
            headers.setContentType(MediaType.APPLICATION_JSON);
            return new HttpEntity<>("{}", headers);
        }
        if (body == Body.RESERVATION_JSON) {
            LocalDate checkIn = LocalDate.now().plusDays(10);
            return new HttpEntity<>(Map.of("propertyId", property.getId(), "checkIn", checkIn,
                    "checkOut", checkIn.plusDays(2), "guests", 1), headers);
        }
        if (body == Body.PROFILE_JSON) {
            return new HttpEntity<>(Map.of("firstname", "Ana", "lastname", "Prueba", "country", "Argentina"), headers);
        }
        if (body == Body.NONE) {
            return new HttpEntity<>(headers);
        }
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        return new HttpEntity<>(body == Body.IMAGE_FORM ? imageForm() : propertyForm(), headers);
    }

    private MultiValueMap<String, Object> imageForm() {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("file", photo());
        return form;
    }

    private MultiValueMap<String, Object> propertyForm() {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        Map.of("title", "Matriz", "category", "APARTMENT", "subCategory", "URBAN", "value", "100",
                "active", "true", "country", "Argentina", "city", "Buenos Aires", "services", "WIFI")
                .forEach(form::add);
        form.add("description", "Permission matrix test");
        form.add("bathroom", "1");
        form.add("bed", "1");
        form.add("bedroom", "1");
        form.add("images", photo());
        return form;
    }

    private ByteArrayResource photo() {
        return new ByteArrayResource(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3}) {
            @Override public String getFilename() { return "test.jpg"; }
        };
    }

    private Property createProperty(User owner) {
        Property property = new Property();
        property.setTitle("Permission matrix test property");
        property.setActive(true);
        property.setBed(1);
        property.setUser(owner);
        property.setImages(List.of());
        return propertyRepository.save(property);
    }

    /** El huésped es otro OWNER: así SELF prueba que un propietario también cancela sus viajes. */
    private Reservation createReservation(User guest) {
        Reservation reservation = new Reservation();
        reservation.setGuest(guest);
        reservation.setProperty(createProperty(createUser(Role.OWNER)));
        reservation.setCheckIn(LocalDate.now().plusDays(10));
        reservation.setCheckOut(LocalDate.now().plusDays(12));
        reservation.setGuests(1);
        reservation.setNightlyPrice(BigDecimal.TEN);
        reservation.setTotal(BigDecimal.valueOf(20));
        reservation.setStatus(ReservationStatus.CONFIRMED);
        reservation.setCreatedAt(Instant.now());
        return reservationRepository.save(reservation);
    }

    private Image createImage(Property property) {
        Image image = new Image();
        image.setName("test.jpg");
        image.setMime("image/jpeg");
        image.setContent(new byte[]{1, 2, 3});
        image.setProperty(property);
        return imageRepository.save(image);
    }

    private User createUser(Role role) {
        return userRepository.save(User.builder()
                .username(UUID.randomUUID() + "@matrix.test")
                .password("sin-login").firstname("Matrix").lastname("Test").role(role).build());
    }
}
