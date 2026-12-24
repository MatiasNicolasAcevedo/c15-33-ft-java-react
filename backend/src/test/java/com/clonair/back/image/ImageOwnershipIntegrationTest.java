package com.clonair.back.image;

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
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Permisos, formatos aceptados y datos expuestos de las imágenes, por HTTP y contra la base. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
class ImageOwnershipIntegrationTest {

    private static final String PASSWORD = "Test1234!";
    private static final String PROPERTIES = "/v1/api/property";
    private static final String IMAGES = "/v1/api/img";
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2, 3};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 1, 2, 3};
    private static final byte[] HTML = "<html><body>no es una imagen</body></html>"
            .getBytes(StandardCharsets.UTF_8);

    @LocalServerPort private int port;
    private ApiClient api;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void createClient() {
        api = new ApiClient(port);
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"USER", "OWNER"})
    void writes_whenImageBelongsToAnotherOwner_return403AndKeepImage(Role role) {
        StoredImage image = createPropertyWithImage(createUser(Role.OWNER));
        HttpHeaders intruder = login(createUser(role));

        ResponseEntity<String> replaced = replace(image.id(), intruder, PNG, "image/png");
        assertProblem(replaced, HttpStatus.FORBIDDEN);
        assertUnchanged(image);

        ResponseEntity<String> deleted = delete(image.id(), intruder);
        assertProblem(deleted, HttpStatus.FORBIDDEN);
        assertUnchanged(image);
    }

    @Test
    void writes_whenImageHasNoProperty_return403() {
        String id = insertImage("image/jpeg", JPEG);
        HttpHeaders owner = login(createUser(Role.OWNER));

        assertProblem(replace(id, owner, PNG, "image/png"), HttpStatus.FORBIDDEN);
        assertProblem(delete(id, owner), HttpStatus.FORBIDDEN);
        assertThat(contentOf(id)).isEqualTo(JPEG);
    }

    @Test
    void replaceAndDelete_whenOwner_return204WithoutBody() {
        User owner = createUser(Role.OWNER);
        StoredImage image = createPropertyWithImage(owner);
        HttpHeaders auth = login(owner);

        ResponseEntity<String> replaced = replace(image.id(), auth, PNG, "image/png");

        // Sin cuerpo: ninguna respuesta puede llevar datos del usuario, de la propiedad ni de su credencial.
        assertThat(replaced.getBody()).isNull();
        assertThat(replaced.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        ResponseEntity<byte[]> served = api.get(IMAGES + "/" + image.id(), byte[].class);
        assertThat(served.getBody()).isEqualTo(PNG);
        assertThat(served.getHeaders().getContentType()).isEqualTo(MediaType.IMAGE_PNG);
        assertThat(jdbcTemplate.queryForObject("select property_id from image where id = ?",
                String.class, image.id())).isEqualTo(image.propertyId());

        insertImage(image.propertyId());
        ResponseEntity<String> deleted = delete(image.id(), auth);

        assertThat(deleted.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(deleted.getBody()).isNull();
        assertThat(count("image where id = ?", image.id())).isZero();
        assertThat(count("property where id = ?", image.propertyId())).isOne();
    }

    @Test
    void delete_whenItIsTheLastPhoto_returns409AndKeepsIt() {
        User owner = createUser(Role.OWNER);
        StoredImage image = createPropertyWithImage(owner);
        HttpHeaders auth = login(owner);
        String second = insertImage(image.propertyId());

        assertThat(delete(second, auth).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertProblem(delete(image.id(), auth), HttpStatus.CONFLICT);

        assertUnchanged(image);
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"USER", "OWNER"})
    void looseUploads_whenAuthenticated_areNotAvailable(Role role) {
        HttpHeaders auth = login(createUser(role));
        Integer before = count("image");

        // "/multi" coincide con "/{id}", que solo admite GET, PUT y DELETE.
        Map<String, HttpStatus> expected = Map.of(
                IMAGES, HttpStatus.NOT_FOUND, IMAGES + "/multi", HttpStatus.METHOD_NOT_ALLOWED);
        expected.forEach((path, status) -> {
            MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
            form.add("file", filePart(JPEG, "suelta.jpg", "image/jpeg"));
            form.add("files", filePart(JPEG, "suelta.jpg", "image/jpeg"));

            ResponseEntity<String> response = api.exchange(
                    path, HttpMethod.POST, multipart(auth, form), String.class);

            assertThat(response.getStatusCode()).as(path).isEqualTo(status);
        });
        assertThat(count("image")).isEqualTo(before);
    }

    @ParameterizedTest
    @ValueSource(strings = {"text/html", "image/png"})
    void replace_whenContentIsHtml_returns400AndKeepsImage(String declaredType) {
        User owner = createUser(Role.OWNER);
        StoredImage image = createPropertyWithImage(owner);

        ResponseEntity<String> response = replace(image.id(), login(owner), HTML, declaredType);

        assertProblem(response, HttpStatus.BAD_REQUEST);
        assertRejectedField(response, "file");
        assertUnchanged(image);
    }

    @ParameterizedTest
    @ValueSource(strings = {"text/html", "image/png", "application/octet-stream"})
    void createProperty_whenAnyImageIsHtml_returns400WithoutPersisting(String declaredType) {
        HttpHeaders auth = login(createUser(Role.OWNER));
        String title = "Rechazada " + UUID.randomUUID();
        Integer imagesBefore = count("image");
        MultiValueMap<String, Object> form = propertyForm(title, filePart(JPEG, "buena.jpg", "image/jpeg"));
        form.add("images", filePart(HTML, "mala.png", declaredType));

        ResponseEntity<String> response = api.post(
                PROPERTIES, multipart(auth, form), String.class);

        assertProblem(response, HttpStatus.BAD_REQUEST);
        assertRejectedField(response, "images");
        assertThat(count("property where title = ?", title)).isZero();
        assertThat(count("image")).isEqualTo(imagesBefore);
    }

    @ParameterizedTest
    @ValueSource(strings = {"foto.jpg", "nueva.png"})
    void updateProperty_whenImageIsHtml_returns400AndKeepsEverything(String filename) {
        User owner = createUser(Role.OWNER);
        StoredImage image = createPropertyWithImage(owner);
        String title = "No aplicada " + UUID.randomUUID();

        ResponseEntity<String> response = api.exchange(PROPERTIES + "/" + image.propertyId(),
                HttpMethod.PUT, multipart(login(owner), propertyForm(title, filePart(HTML, filename, "image/png"))),
                String.class);

        assertProblem(response, HttpStatus.BAD_REQUEST);
        assertUnchanged(image);
        assertThat(count("property where title = ?", title)).isZero();
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void updateProperty_whenOnlyOneImageIsHtml_returns400AndKeepsEverything(boolean keepsCurrent) {
        User owner = createUser(Role.OWNER);
        StoredImage image = createPropertyWithImage(owner);
        Integer imagesBefore = count("image");
        String title = "No aplicada " + UUID.randomUUID();
        // La válida lleva el nombre de la guardada: si algo se aplicara, cambiaría su contenido.
        MultiValueMap<String, Object> form = propertyForm(title, filePart(PNG, "foto.jpg", "image/png"));
        form.add("images", filePart(HTML, "mala.png", "image/png"));
        if (keepsCurrent) {
            form.add("keptImageIds", image.id());
        }

        ResponseEntity<String> response = api.exchange(PROPERTIES + "/" + image.propertyId(),
                HttpMethod.PUT, multipart(login(owner), form), String.class);

        assertProblem(response, HttpStatus.BAD_REQUEST);
        assertRejectedField(response, "images");
        assertUnchanged(image);
        assertThat(count("image")).isEqualTo(imagesBefore);
        assertThat(count("property where title = ?", title)).isZero();
    }

    @Test
    void createProperty_whenDeclaredTypeIsWrong_storesTypeDetectedFromContent() {
        User owner = createUser(Role.OWNER);

        StoredImage image = createPropertyWithImage(owner, filePart(PNG, "foto.jpg", "text/html"));

        assertThat(mimeOf(image.id())).isEqualTo("image/png");
    }

    @Test
    void read_whenStoredTypeIsNotAnAllowedImage_isServedAsDownload() {
        // Filas guardadas antes de validar el contenido.
        String id = insertImage("text/html", HTML);

        ResponseEntity<byte[]> response = api.get(IMAGES + "/" + id, byte[].class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_OCTET_STREAM);
        assertThat(response.getHeaders().getContentDisposition().isAttachment()).isTrue();
        assertThat(response.getHeaders().getFirst("X-Content-Type-Options")).isEqualTo("nosniff");
    }

    @Test
    void requests_whenImageDoesNotExist_return404() {
        HttpHeaders owner = login(createUser(Role.OWNER));

        assertProblem(api.get(IMAGES + "/missing", String.class), HttpStatus.NOT_FOUND);
        assertProblem(api.get(IMAGES + "/missing/url", String.class), HttpStatus.NOT_FOUND);
        assertProblem(replace("missing", owner, PNG, "image/png"), HttpStatus.NOT_FOUND);
        assertProblem(delete("missing", owner), HttpStatus.NOT_FOUND);
    }

    @Test
    void property_whenItHasImages_returnsIdsThatServeThemWithoutToken() {
        StoredImage image = createPropertyWithImage(createUser(Role.OWNER), filePart(PNG, "foto.png", "image/png"));

        JsonNode detail = api.get(PROPERTIES + "/" + image.propertyId(), JsonNode.class).getBody();
        JsonNode catalog = api.get(PROPERTIES, JsonNode.class).getBody();

        assertThat(detail.path("imageIds")).extracting(JsonNode::asString).containsExactly(image.id());
        assertThat(catalog).filteredOn(item -> image.propertyId().equals(item.path("id").asString()))
                .singleElement()
                .satisfies(item -> assertThat(item.path("imageIds")).isEqualTo(detail.path("imageIds")));
        ResponseEntity<byte[]> served = api.get(
                IMAGES + "/" + detail.path("imageIds").path(0).asString(), byte[].class);
        assertThat(served.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(served.getHeaders().getContentType()).isEqualTo(MediaType.IMAGE_PNG);
        assertThat(served.getBody()).isEqualTo(PNG);
    }

    @Test
    void read_whenPropertyIsInactive_isHiddenLikeTheProperty() {
        StoredImage image = createPropertyWithImage(createUser(Role.OWNER));
        deactivate(image);

        for (HttpHeaders viewer : List.of(new HttpHeaders(),
                login(createUser(Role.USER)), login(createUser(Role.OWNER)))) {
            assertProblem(read(IMAGES + "/" + image.id(), viewer), HttpStatus.NOT_FOUND);
            assertProblem(read(IMAGES + "/" + image.id() + "/url", viewer), HttpStatus.NOT_FOUND);
        }
    }

    @Test
    void read_whenPropertyIsInactive_isVisibleToOwnerAdminAndItsGuests() {
        User owner = createUser(Role.OWNER);
        User guest = createUser(Role.USER);
        StoredImage image = createPropertyWithImage(owner);
        insertReservation(guest, image.propertyId());
        deactivate(image);

        for (User viewer : List.of(owner, createUser(Role.ADMIN), guest)) {
            HttpHeaders auth = login(viewer);
            assertThat(read(IMAGES + "/" + image.id(), auth).getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(read(IMAGES + "/" + image.id() + "/url", auth).getStatusCode()).isEqualTo(HttpStatus.OK);
        }
    }

    private record StoredImage(String id, String propertyId) { }

    private StoredImage createPropertyWithImage(User owner) {
        return createPropertyWithImage(owner, filePart(JPEG, "foto.jpg", "image/jpeg"));
    }

    private StoredImage createPropertyWithImage(User owner, HttpEntity<ByteArrayResource> file) {
        String title = "Imagenes " + UUID.randomUUID();
        ResponseEntity<String> response = api.post(
                PROPERTIES, multipart(login(owner), propertyForm(title, file)), String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return jdbcTemplate.queryForObject("""
                select i.id, p.id from property p
                join image i on i.property_id = p.id where p.title = ?""",
                (row, n) -> new StoredImage(row.getString(1), row.getString(2)), title);
    }

    private String insertImage(String mime, byte[] content) {
        String id = UUID.randomUUID().toString();
        jdbcTemplate.update("insert into image (id, name, mime, content) values (?, 'suelta', ?, ?)",
                id, mime, content);
        return id;
    }

    private String insertImage(String propertyId) {
        String id = insertImage("image/jpeg", JPEG);
        jdbcTemplate.update("update image set property_id = ? where id = ?", propertyId, id);
        return id;
    }

    private void deactivate(StoredImage image) {
        jdbcTemplate.update("update property set active = false where id = ?", image.propertyId());
    }

    private void insertReservation(User guest, String propertyId) {
        jdbcTemplate.update("""
                insert into reservation (id, guest_id, property_id, check_in, check_out, guests, nightly_price, total, status, created_at)
                values (?, ?, ?, '2026-01-01', '2026-01-02', 1, 100, 100, 'CANCELLED', now())""",
                UUID.randomUUID().toString(), guest.getId(), propertyId);
    }

    private ResponseEntity<String> read(String path, HttpHeaders auth) {
        return api.exchange(path, HttpMethod.GET, new HttpEntity<>(auth), String.class);
    }

    private ResponseEntity<String> replace(String id, HttpHeaders auth, byte[] content, String type) {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("file", filePart(content, "reemplazo.png", type));
        return api.exchange(IMAGES + "/" + id, HttpMethod.PUT, multipart(auth, form), String.class);
    }

    private ResponseEntity<String> delete(String id, HttpHeaders auth) {
        return api.exchange(IMAGES + "/" + id, HttpMethod.DELETE, new HttpEntity<>(auth), String.class);
    }

    private void assertUnchanged(StoredImage image) {
        assertThat(count("image where id = ? and property_id = ?", image.id(), image.propertyId())).isOne();
        assertThat(contentOf(image.id())).isEqualTo(JPEG);
        assertThat(mimeOf(image.id())).isEqualTo("image/jpeg");
    }

    private void assertProblem(ResponseEntity<String> response, HttpStatus status) {
        assertThat(response.getStatusCode()).isEqualTo(status);
        assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON);
    }

    private void assertRejectedField(ResponseEntity<String> response, String field) {
        assertThat(response.getBody()).contains("\"errors\":{\"" + field + "\":\"solo admite fotos JPEG, PNG o WebP\"}");
    }

    private byte[] contentOf(String id) {
        return jdbcTemplate.queryForObject("select content from image where id = ?", byte[].class, id);
    }

    private String mimeOf(String id) {
        return jdbcTemplate.queryForObject("select mime from image where id = ?", String.class, id);
    }

    private Integer count(String fromWhere, Object... args) {
        return jdbcTemplate.queryForObject("select count(*) from " + fromWhere, Integer.class, args);
    }

    private MultiValueMap<String, Object> propertyForm(String title, HttpEntity<ByteArrayResource> file) {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("title", title);
        form.add("category", "APARTMENT");
        form.add("subCategory", "URBAN");
        form.add("description", "Image ownership test");
        form.add("value", "100");
        form.add("active", "true");
        form.add("country", "Argentina");
        form.add("city", "Buenos Aires");
        form.add("bathroom", "1");
        form.add("bed", "1");
        form.add("bedroom", "1");
        form.add("services", "WIFI");
        form.add("images", file);
        return form;
    }

    private HttpEntity<ByteArrayResource> filePart(byte[] content, String filename, String type) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.valueOf(type));
        return new HttpEntity<>(new ByteArrayResource(content) {
            @Override public String getFilename() { return filename; }
        }, headers);
    }

    private HttpEntity<MultiValueMap<String, Object>> multipart(HttpHeaders auth, MultiValueMap<String, Object> form) {
        HttpHeaders headers = new HttpHeaders();
        headers.putAll(auth);
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        return new HttpEntity<>(form, headers);
    }

    private User createUser(Role role) {
        return userRepository.save(User.builder()
                .username(UUID.randomUUID() + "@image.test")
                .password(passwordEncoder.encode(PASSWORD))
                .firstname("Image").lastname("Test").role(role).build());
    }

    private HttpHeaders login(User user) {
        ResponseEntity<AuthResponse> login = api.post("/v1/api/auth/login",
                new LoginRequest(user.getUsername(), PASSWORD), AuthResponse.class);
        assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(login.getBody()).isNotNull();
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(login.getBody().getToken());
        return headers;
    }
}
