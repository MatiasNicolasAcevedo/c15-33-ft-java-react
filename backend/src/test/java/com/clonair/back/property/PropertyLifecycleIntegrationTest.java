package com.clonair.back.property;

import com.clonair.back.ApiClient;
import com.clonair.back.TestcontainersConfiguration;
import com.clonair.back.security.auth.AuthResponse;
import com.clonair.back.security.request.LoginRequest;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import com.clonair.back.user.UserRepository;
import tools.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import java.util.stream.StreamSupport;

import static org.assertj.core.api.Assertions.assertThat;

/** Efectos en la base de crear, editar y borrar propiedades y usuarios por HTTP. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
class PropertyLifecycleIntegrationTest {

    private static final String PASSWORD = "Test1234!";
    private static final String PROPERTIES = "/v1/api/property";

    @LocalServerPort private int port;
    private ApiClient api;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private TransactionTemplate transactionTemplate;

    @BeforeEach
    void createClient() {
        api = new ApiClient(port);
    }

    @Test
    void delete_whenOwnerHasTwoProperties_keepsAccountAndOtherProperty() {
        User owner = createUser(Role.OWNER);
        HttpHeaders auth = login(owner);
        PropertyRow deleted = createProperty(auth, "Borrada");
        PropertyRow kept = createProperty(auth, "Conservada");

        ResponseEntity<String> response = api.exchange(PROPERTIES + "/" + deleted.id(),
                HttpMethod.DELETE, new HttpEntity<>(auth), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(attemptLogin(owner).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertRemoved(deleted);
        assertStored(kept, owner);
        assertThat(api.get(PROPERTIES, String.class).getBody())
                .contains(kept.id()).doesNotContain(deleted.id());
    }

    @Test
    void deleteUser_whenAdmin_removesOnlyThatUsersProperties() {
        User owner = createUser(Role.OWNER);
        User otherOwner = createUser(Role.OWNER);
        HttpHeaders auth = login(owner);
        PropertyRow first = createProperty(auth, "Primera");
        PropertyRow second = createProperty(auth, "Segunda");
        PropertyRow foreign = createProperty(login(otherOwner), "Ajena");

        ResponseEntity<String> response = api.exchange("/v1/api/user/" + owner.getId(),
                HttpMethod.DELETE, new HttpEntity<>(login(createUser(Role.ADMIN))), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(userRepository.existsById(owner.getId())).isFalse();
        assertRemoved(first);
        assertRemoved(second);
        assertStored(foreign, otherOwner);
    }

    @Test
    void update_whenOwner_returns200AndKeepsOwnerAndOtherProperty() {
        User owner = createUser(Role.OWNER);
        HttpHeaders auth = login(owner);
        PropertyRow edited = createProperty(auth, "Original");
        PropertyRow other = createProperty(auth, "Otra");

        ResponseEntity<String> response = api.exchange(PROPERTIES + "/" + edited.id(),
                HttpMethod.PUT, form(auth, "Editada"), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(jdbcTemplate.queryForObject("select title from property where id = ?",
                String.class, edited.id())).isEqualTo("Editada");
        assertStored(edited, owner);
        assertStored(other, owner);
        assertThat(attemptLogin(owner).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    /** La app no las crea, pero la columna admite que falte el dueño: una sola fila no puede romper el catálogo. */
    @Test
    void property_whenItHasNoOwner_isListedAndOnlyAnAdminCanChangeIt() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow orphan = createProperty(auth, "Sin dueño");
        PropertyRow other = createProperty(auth, "Con dueño");
        jdbcTemplate.update("update property set user_id = null where id = ?", orphan.id());
        String path = PROPERTIES + "/" + orphan.id();

        ResponseEntity<String> catalog = api.get(PROPERTIES, String.class);
        assertThat(catalog.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(catalog.getBody()).contains(orphan.id(), other.id());
        assertThat(detail(orphan).path("hostName").asString()).isEqualTo("Anfitrión");

        assertThat(update(orphan, form(auth, "Ajena")).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(api.exchange(path, HttpMethod.DELETE, new HttpEntity<>(auth), String.class).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(detail(orphan).path("title").asString()).startsWith("Sin dueño ");

        HttpHeaders admin = login(createUser(Role.ADMIN));
        assertThat(api.exchange(path, HttpMethod.DELETE, new HttpEntity<>(admin), String.class).getStatusCode())
                .isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(count("property where id = ?", orphan.id())).isZero();
    }

    @Test
    void update_whenPhotoIsNew_detailShowsItAndNotThePreviousOne() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createProperty(auth, "Foto");
        PropertyRow other = createProperty(auth, "Otra foto");

        assertThat(update(edited, form(auth, "Foto nueva", file("nueva.jpg", 7))).getStatusCode())
                .isEqualTo(HttpStatus.OK);

        JsonNode imageIds = detail(edited).path("imageIds");
        assertThat(imageIds).hasSize(1);
        assertThat(imageIds.path(0).asString()).isNotEqualTo(edited.imageId());
        assertThat(photo(imageIds.path(0).asString())).isEqualTo(jpeg(7));
        assertThat(count("image where id = ?", edited.imageId())).isZero();
        assertThat(count("image where id = ? and property_id = ?", other.imageId(), other.id())).isOne();
    }

    @Test
    void update_whenPhotosShareTheirName_keepsEachOne() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createProperty(auth, "Mismo nombre");

        // Los celulares suelen mandar todas las fotos con el mismo nombre; la guardada también se llama así.
        assertThat(update(edited, form(auth, "Dos fotos", file("test.jpg", 7), file("test.jpg", 8))).getStatusCode())
                .isEqualTo(HttpStatus.OK);

        assertThat(detail(edited).path("imageIds")).extracting(id -> photo(id.asString()))
                .containsExactlyInAnyOrder(jpeg(7), jpeg(8));
        assertThat(count("image where property_id = ?", edited.id())).isEqualTo(2);
    }

    @Test
    void photos_areReturnedInUploadOrder_whenCreatedAndWhenReplaced() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        String title = "Orden " + UUID.randomUUID();
        // Los ids son aleatorios: con seis fotos es muy improbable que el orden salga bien de casualidad.
        assertThat(api.post(PROPERTIES, form(auth, title, files(1, 2, 3, 4, 5, 6)), String.class)
                .getStatusCode()).isEqualTo(HttpStatus.CREATED);
        PropertyRow edited = findByTitle(title);
        assertThat(photos(edited)).containsExactly(jpeg(1), jpeg(2), jpeg(3), jpeg(4), jpeg(5), jpeg(6));

        // Fotos nuevas mezcladas con dos que ya estaban (mismo nombre) y cambiaron de lugar.
        assertThat(update(edited, form(auth, title, files(7, 6, 8, 1, 9, 10))).getStatusCode())
                .isEqualTo(HttpStatus.OK);
        assertThat(photos(edited)).containsExactly(jpeg(7), jpeg(6), jpeg(8), jpeg(1), jpeg(9), jpeg(10));
    }

    @Test
    void photos_withoutPosition_areKeptAtTheEnd() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        String title = "Sin posición " + UUID.randomUUID();
        api.post(PROPERTIES, form(auth, title, files(1, 2, 3, 4)), String.class);
        PropertyRow row = findByTitle(title);

        // Así quedan las fotos guardadas antes de que existiera la columna.
        jdbcTemplate.update("update image set position = null where property_id = ? and name in ('1.jpg', '2.jpg')",
                row.id());

        assertThat(photos(row)).hasSize(4).startsWith(jpeg(3), jpeg(4)).contains(jpeg(1), jpeg(2));
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void update_whenNoPhotoIsChosen_savesTheDataAndKeepsThePhotos(boolean sendsEmptyPart) {
        User owner = createUser(Role.OWNER);
        HttpHeaders auth = login(owner);
        PropertyRow edited = createProperty(auth, "Sin tocar fotos");
        // Un selector de archivos sin elegir nada manda una parte vacía; otros clientes no mandan el campo.
        HttpEntity<MultiValueMap<String, Object>> request = sendsEmptyPart
                ? form(auth, "Solo datos", emptyFile()) : form(auth, "Solo datos", new Resource[0]);
        request.getBody().set("value", "250");
        request.getBody().set("services", "KITCHEN,WIFI");

        assertThat(update(edited, request).getStatusCode()).isEqualTo(HttpStatus.OK);

        JsonNode detail = detail(edited);
        assertThat(detail.path("title").asString()).isEqualTo("Solo datos");
        assertThat(detail.path("value").asDouble()).isEqualTo(250);
        assertThat(detail.path("services")).extracting(JsonNode::asString).containsExactlyInAnyOrder("KITCHEN", "WIFI");
        assertThat(detail.path("imageIds")).extracting(JsonNode::asString).containsExactly(edited.imageId());
        assertStored(edited, owner);
    }

    @Test
    void create_returnsTheStoredProperty_likeItsDetail() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        String title = "Devuelta " + UUID.randomUUID();

        ResponseEntity<JsonNode> response = api.post(
                PROPERTIES, form(auth, title, files(1, 2, 3)), JsonNode.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        PropertyRow stored = findByTitle(title);
        assertThat(response.getBody().path("id").asString()).isEqualTo(stored.id());
        assertThat(response.getBody()).isEqualTo(detail(stored));
    }

    @Test
    void update_whenSomePhotosAreKept_removesTheOthersAndAddsTheNewOnesAtTheEnd() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createWithPhotos(auth, 1, 2, 3);
        PropertyRow other = createProperty(auth, "Otra");
        List<String> ids = imageIds(edited);

        // La nueva se llama como una que se conserva: no la pisa. Las que quedan van en el orden en que llegan sus ids.
        assertThat(update(edited, keeping(form(auth, "Fotos", file("3.jpg", 9)), ids.get(2), ids.get(0))).getStatusCode())
                .isEqualTo(HttpStatus.OK);

        assertThat(imageIds(edited)).hasSize(3).startsWith(ids.get(2), ids.get(0));
        assertThat(photos(edited)).containsExactly(jpeg(3), jpeg(1), jpeg(9));
        assertThat(count("image where id = ?", ids.get(1))).isZero();
        assertThat(count("image where property_id = ?", edited.id())).isEqualTo(3);
        assertThat(count("image where id = ?", other.imageId())).isOne();
    }

    @Test
    void update_whenPhotosAreOnlyRemovedOrOnlyAdded_appliesJustThat() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createWithPhotos(auth, 1, 2);
        List<String> ids = imageIds(edited);

        assertThat(update(edited, keeping(form(auth, "Sin la portada", new Resource[0]), ids.get(1))).getStatusCode())
                .isEqualTo(HttpStatus.OK);
        assertThat(imageIds(edited)).containsExactly(ids.get(1));

        assertThat(update(edited, keeping(form(auth, "Una más", file("3.jpg", 3)), ids.get(1))).getStatusCode())
                .isEqualTo(HttpStatus.OK);
        assertThat(photos(edited)).containsExactly(jpeg(2), jpeg(3));

        // Ninguna de las que había: lista vacía, que no es lo mismo que no mandar el campo.
        assertThat(update(edited, keeping(form(auth, "Todas nuevas", file("4.jpg", 4)), "")).getStatusCode())
                .isEqualTo(HttpStatus.OK);
        assertThat(photos(edited)).containsExactly(jpeg(4));
    }

    @Test
    void update_whenKeptPhotosAreNotValid_returns400AndChangesNothing() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createWithPhotos(auth, 1, 2);
        PropertyRow other = createProperty(auth, "Otra");
        List<String> ids = imageIds(edited);
        String title = detail(edited).path("title").asString();

        List.of(
                keeping(form(auth, "Ninguna", new Resource[0]), ""),
                keeping(form(auth, "Once", files(3, 4, 5, 6, 7, 8, 9, 10, 11)), ids.get(0), ids.get(1)),
                keeping(form(auth, "Ajena", new Resource[0]), ids.get(0), other.imageId())
        ).forEach(request -> {
            ResponseEntity<String> response = update(edited, request);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(response.getBody()).contains("\"errors\":{\"images\":");
            assertThat(detail(edited).path("title").asString()).isEqualTo(title);
            assertThat(imageIds(edited)).isEqualTo(ids);
            assertThat(count("image where property_id = ?", other.id())).isOne();
        });

        assertThat(update(edited, keeping(form(auth, "Diez", files(3, 4, 5, 6, 7, 8, 9, 10)), ids.get(0), ids.get(1)))
                .getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(photos(edited)).containsExactly(IntStream.rangeClosed(1, 10)
                .mapToObj(PropertyLifecycleIntegrationTest::jpeg).toArray(byte[][]::new));
    }

    @Test
    void update_whenPhotosAreReordered_savesTheChosenOrder() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createWithPhotos(auth, 1, 2, 3);
        List<String> ids = imageIds(edited);

        assertThat(update(edited, keeping(form(auth, "Al revés", new Resource[0]), ids.get(2), ids.get(1), ids.get(0)))
                .getStatusCode()).isEqualTo(HttpStatus.OK);

        assertThat(imageIds(edited)).containsExactly(ids.get(2), ids.get(1), ids.get(0));
        assertThat(photos(edited)).containsExactly(jpeg(3), jpeg(2), jpeg(1));
    }

    @Test
    void update_whenNewPhotosHavePositions_placesThemAmongTheKeptOnes() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createWithPhotos(auth, 1, 2);
        List<String> ids = imageIds(edited);

        // La primera foto nueva va tercera; la segunda es la portada.
        assertThat(update(edited, placing(keeping(form(auth, "Portada nueva", files(8, 9)), ids.get(1), ids.get(0)), "2", "0"))
                .getStatusCode()).isEqualTo(HttpStatus.OK);

        assertThat(photos(edited)).containsExactly(jpeg(9), jpeg(2), jpeg(8), jpeg(1));
    }

    @Test
    void update_whenPositionsAreNotValid_returns400AndChangesNothing() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createWithPhotos(auth, 1, 2);
        List<String> ids = imageIds(edited);
        String title = detail(edited).path("title").asString();

        // Con dos que se conservan y dos nuevas, los lugares van de 0 a 3.
        List.of(List.of("0"), List.of("0", "1", "2"), List.of("1", "1"), List.of("0", "4"), List.of("-1", "0"),
                List.of("0", "")).forEach(positions -> {
            ResponseEntity<String> response = update(edited, placing(
                    keeping(form(auth, "Mal", files(8, 9)), ids.get(0), ids.get(1)), positions.toArray(String[]::new)));

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(response.getBody()).contains("\"errors\":{\"newImagePositions\":");
            assertThat(detail(edited).path("title").asString()).isEqualTo(title);
            assertThat(imageIds(edited)).isEqualTo(ids);
        });
        assertThat(update(edited, placing(keeping(form(auth, "Texto", file("8.jpg", 8)), ids.get(0)), "primera"))
                .getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(imageIds(edited)).isEqualTo(ids);
    }

    /** Borrar fotos sueltas a la vez tampoco puede dejarla sin ninguna: el segundo borrado ya ve el primero. */
    @Test
    void deletePhoto_whenTwoDeletesRace_neverLeavesThePropertyWithoutPhotos() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createWithPhotos(auth, 1, 2);
        List<String> ids = imageIds(edited);

        List<CompletableFuture<Integer>> deletes = transactionTemplate.execute(transaction -> {
            jdbcTemplate.queryForObject("select id from property where id = ? for update", String.class, edited.id());
            List<CompletableFuture<Integer>> sent = ids.stream()
                    .map(id -> CompletableFuture.supplyAsync(() -> api.exchange("/v1/api/img/" + id, HttpMethod.DELETE,
                            new HttpEntity<>(auth), String.class).getStatusCode().value()))
                    .toList();
            sleep(1500);
            assertThat(sent).noneMatch(CompletableFuture::isDone);
            return sent;
        });

        assertThat(deletes).extracting(CompletableFuture::join).containsExactlyInAnyOrder(204, 409);
        assertThat(imageIds(edited)).hasSize(1);
    }

    /** El test retiene la fila hasta que los dos guardados están esperando, como en las reservas. */
    @Test
    void update_whenTwoSavesRaceKeepingDifferentPhotos_neverLeavesThePropertyWithoutPhotos() {
        HttpHeaders auth = login(createUser(Role.OWNER));
        PropertyRow edited = createWithPhotos(auth, 1, 2);

        List<CompletableFuture<Integer>> saves = transactionTemplate.execute(transaction -> {
            List<String> ids = jdbcTemplate.queryForList(
                    "select id from image where property_id = ? order by position", String.class, edited.id());
            jdbcTemplate.queryForObject("select id from property where id = ? for update", String.class, edited.id());
            List<CompletableFuture<Integer>> sent = ids.stream()
                    .map(id -> CompletableFuture.supplyAsync(() -> update(edited,
                            keeping(form(auth, "Solo una", new Resource[0]), id)).getStatusCode().value()))
                    .toList();
            sleep(1500);
            assertThat(sent).noneMatch(CompletableFuture::isDone);
            return sent;
        });

        assertThat(saves).extracting(CompletableFuture::join).containsExactlyInAnyOrder(200, 400);
        assertThat(imageIds(edited)).hasSize(1);
    }

    private static void sleep(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private PropertyRow createWithPhotos(HttpHeaders auth, int... numbers) {
        String title = "Con fotos " + UUID.randomUUID();
        assertThat(api.post(PROPERTIES, form(auth, title, files(numbers)), String.class)
                .getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return findByTitle(title);
    }

    /** Agrega al pedido las fotos guardadas que se conservan. */
    private static HttpEntity<MultiValueMap<String, Object>> keeping(
            HttpEntity<MultiValueMap<String, Object>> request, String... ids) {
        List.of(ids).forEach(id -> request.getBody().add("keptImageIds", id));
        return request;
    }

    /** Agrega al pedido el lugar final de cada foto nueva. */
    private static HttpEntity<MultiValueMap<String, Object>> placing(
            HttpEntity<MultiValueMap<String, Object>> request, String... positions) {
        List.of(positions).forEach(position -> request.getBody().add("newImagePositions", position));
        return request;
    }

    private List<String> imageIds(PropertyRow row) {
        return StreamSupport.stream(detail(row).path("imageIds").spliterator(), false).map(JsonNode::asString).toList();
    }

    private ResponseEntity<String> update(PropertyRow row, HttpEntity<MultiValueMap<String, Object>> request) {
        return api.exchange(PROPERTIES + "/" + row.id(), HttpMethod.PUT, request, String.class);
    }

    private JsonNode detail(PropertyRow row) {
        return api.get(PROPERTIES + "/" + row.id(), JsonNode.class).getBody();
    }

    private byte[] photo(String id) {
        return api.get("/v1/api/img/" + id, byte[].class).getBody();
    }

    private List<byte[]> photos(PropertyRow row) {
        return StreamSupport.stream(detail(row).path("imageIds").spliterator(), false)
                .map(id -> photo(id.asString())).toList();
    }

    private static byte[] jpeg(int lastByte) {
        return new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) lastByte};
    }

    private static Resource file(String name, int lastByte) {
        return resource(name, jpeg(lastByte));
    }

    /** Un archivo por número, con ese número como nombre y contenido. */
    private static Resource[] files(int... numbers) {
        return IntStream.of(numbers).mapToObj(n -> file(n + ".jpg", n)).toArray(Resource[]::new);
    }

    private static Resource emptyFile() {
        return resource("", new byte[0]);
    }

    private static Resource resource(String name, byte[] content) {
        return new ByteArrayResource(content) {
            @Override public String getFilename() { return name; }
        };
    }

    private record PropertyRow(String id, String locationId, String imageId) { }

    private PropertyRow createProperty(HttpHeaders auth, String title) {
        String uniqueTitle = title + " " + UUID.randomUUID();
        ResponseEntity<String> response = api.post(
                PROPERTIES, form(auth, uniqueTitle), String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return findByTitle(uniqueTitle);
    }

    private PropertyRow findByTitle(String title) {
        return jdbcTemplate.queryForObject("""
                select p.id, p.location_id, i.id from property p
                join image i on i.property_id = p.id where p.title = ? limit 1""",
                (row, n) -> new PropertyRow(row.getString(1), row.getString(2), row.getString(3)), title);
    }

    private void assertStored(PropertyRow row, User owner) {
        assertThat(count("property where user_id = ? and id = ?", owner.getId(), row.id())).isOne();
        assertThat(count("location where id = ?", row.locationId())).isOne();
        assertThat(count("image where id = ?", row.imageId())).isOne();
    }

    private void assertRemoved(PropertyRow row) {
        assertThat(count("property where id = ?", row.id())).isZero();
        assertThat(count("location where id = ?", row.locationId())).isZero();
        assertThat(count("image where id = ?", row.imageId())).isZero();
    }

    private Integer count(String fromWhere, Object... args) {
        return jdbcTemplate.queryForObject("select count(*) from " + fromWhere, Integer.class, args);
    }

    private HttpEntity<MultiValueMap<String, Object>> form(HttpHeaders auth, String title) {
        return form(auth, title, file("test.jpg", 1));
    }

    private HttpEntity<MultiValueMap<String, Object>> form(HttpHeaders auth, String title, Resource... images) {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("title", title);
        form.add("category", "APARTMENT");
        form.add("subCategory", "URBAN");
        form.add("description", "Lifecycle test");
        form.add("value", "100");
        form.add("active", "true");
        form.add("country", "Argentina");
        form.add("city", "Buenos Aires");
        form.add("bathroom", "1");
        form.add("bed", "1");
        form.add("bedroom", "1");
        form.add("services", "WIFI");
        for (Resource image : images) {
            form.add("images", image);
        }
        HttpHeaders headers = new HttpHeaders();
        headers.putAll(auth);
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        return new HttpEntity<>(form, headers);
    }

    private User createUser(Role role) {
        return userRepository.save(User.builder()
                .username(UUID.randomUUID() + "@lifecycle.test")
                .password(passwordEncoder.encode(PASSWORD))
                .firstname("Lifecycle").lastname("Test").role(role).build());
    }

    private HttpHeaders login(User user) {
        ResponseEntity<AuthResponse> login = attemptLogin(user);
        assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(login.getBody()).isNotNull();
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(login.getBody().getToken());
        return headers;
    }

    private ResponseEntity<AuthResponse> attemptLogin(User user) {
        return api.post("/v1/api/auth/login",
                new LoginRequest(user.getUsername(), PASSWORD), AuthResponse.class);
    }
}
