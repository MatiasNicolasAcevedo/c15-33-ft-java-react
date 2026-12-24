package com.clonair.back.common.validation;

import com.clonair.back.TestcontainersConfiguration;
import com.clonair.back.security.jwt.JwtService;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import com.clonair.back.user.UserRepository;
import tools.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** Datos inválidos por HTTP: 400 con el campo en `errors` y nada guardado. */
@AutoConfigureTestRestTemplate
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
class RequestValidationIntegrationTest {

    private static final String REGISTER = "/v1/api/auth/register";
    private static final String LOGIN = "/v1/api/auth/login";
    private static final String PROPERTIES = "/v1/api/property";
    private static final int MAX_IMAGE_BYTES = 10 * 1024 * 1024;

    @Autowired private TestRestTemplate restTemplate;
    @Autowired private UserRepository userRepository;
    @Autowired private JwtService jwtService;
    @Autowired private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void configureHttpClient() {
        // HttpURLConnection en JDK 17 no permite leer un 401 de un POST en modo streaming.
        restTemplate.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());
    }

    @Test
    void register_whenEverythingIsMissing_returns400WithEveryFieldAndStoresNothing() {
        Integer before = count("user");

        assertInvalid(restTemplate.postForEntity(REGISTER, Map.of(), JsonNode.class),
                "username", "password", "firstname", "lastname", "country", "role");
        assertInvalid(restTemplate.postForEntity(REGISTER, Map.of("username", "", "password", "", "firstname", "",
                "lastname", "", "country", "", "role", ""), JsonNode.class),
                "username", "password", "firstname", "lastname", "country", "role");
        assertThat(count("user")).isEqualTo(before);
    }

    static Stream<Arguments> invalidRegistrations() {
        return Stream.of(
                Arguments.of("username", "sin-arroba"),
                Arguments.of("username", "sin-punto@dominio"),
                Arguments.of("username", "con espacio@dominio.com"),
                Arguments.of("username", "dos@arrobas@dominio.com"),
                Arguments.of("username", "a".repeat(250) + "@a.com"),
                Arguments.of("password", "Corta1!"),
                Arguments.of("password", "sinmayuscula1"),
                Arguments.of("password", "SinNumeros"),
                // BCrypt ignora lo que pasa de 72 bytes: 40 «ñ» ocupan 80.
                Arguments.of("password", "Aa1" + "a".repeat(70)),
                Arguments.of("password", "Aa1" + "ñ".repeat(40)),
                Arguments.of("firstname", "   "),
                Arguments.of("firstname", "a".repeat(256)),
                Arguments.of("lastname", "a".repeat(256)),
                Arguments.of("country", "a".repeat(256)),
                Arguments.of("contact", "1".repeat(31)),
                Arguments.of("role", "ADMIN"));
    }

    @ParameterizedTest
    @MethodSource("invalidRegistrations")
    void register_whenOneFieldIsInvalid_returns400WithOnlyThatField(String field, String value) {
        Map<String, String> body = registration();
        body.put(field, value);

        ResponseEntity<JsonNode> response = restTemplate.postForEntity(REGISTER, body, JsonNode.class);

        assertInvalid(response, field);
        assertThat(count("user where username = ?", body.get("username"))).isZero();
    }

    @Test
    void register_whenPasswordIsRejected_doesNotEchoIt() {
        Map<String, String> body = registration();
        body.put("password", "secretito");

        ResponseEntity<JsonNode> response = restTemplate.postForEntity(REGISTER, body, JsonNode.class);

        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().toString()).doesNotContain("secretito");
    }

    @Test
    void register_whenValuesAreAtTheLimit_returns201() {
        Map<String, String> body = registration();
        body.put("password", "Aa1" + "a".repeat(69));
        body.put("firstname", "ñ".repeat(255));
        body.put("contact", "1".repeat(30));

        assertThat(restTemplate.postForEntity(REGISTER, body, JsonNode.class).getStatusCode())
                .isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void login_whenCredentialsAreMissing_returns400AndOldWeakPasswordsStillGet401() {
        assertInvalid(restTemplate.postForEntity(LOGIN, Map.of(), JsonNode.class), "username", "password");
        assertInvalid(restTemplate.postForEntity(LOGIN, Map.of("username", " ", "password", ""), JsonNode.class),
                "username", "password");
        // El login no aplica el formato del registro: hay cuentas anteriores a esta regla.
        assertThat(restTemplate.postForEntity(LOGIN, Map.of("username", "viejo", "password", "corta"), JsonNode.class)
                .getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void createProperty_whenEverythingIsMissing_returns400WithEveryField() {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("otro", "valor");

        assertInvalid(create(form), "title", "category", "subCategory", "description", "value", "active",
                "images", "country", "city", "bathroom", "bed", "bedroom", "services");
    }

    @ParameterizedTest
    @CsvSource({
            "value, -5", "value, 0", "value, 1000000.01", "value, NaN", "value, Infinity", "value, abc", "value, ''",
            "title, ' '", "description, ''", "country, ''", "city, ''",
            "category, CASTLE", "category, ''", "subCategory, MOON", "services, 'WIFI,JACUZZI'",
            "bathroom, 0", "bed, -1", "bedroom, 1.5", "bedroom, 99999999999", "active, quizas"
    })
    void createAndUpdateProperty_whenOneFieldIsInvalid_return400WithOnlyThatField(String field, String value) {
        assertRejectedOnCreateAndUpdate(field, value);
    }

    @ParameterizedTest
    @CsvSource({"title, 101", "description, 256", "country, 256", "city, 256"})
    void createAndUpdateProperty_whenTextIsTooLong_return400WithThatField(String field, int length) {
        assertRejectedOnCreateAndUpdate(field, "a".repeat(length));
    }

    @Test
    void createProperty_whenTextsAreAtTheLimit_countsLineBreaksOnceAndReturns201() {
        String title = UUID.randomUUID() + "t".repeat(64);
        MultiValueMap<String, Object> form = propertyForm(title);
        // Los navegadores mandan cada salto de línea como \r\n, pero el formulario lo cuenta como un carácter.
        form.set("description", "a".repeat(200) + "\r\n".repeat(55));
        form.set("value", "1000000");

        assertThat(create(form).getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(jdbcTemplate.queryForObject("select description from property where title = ?", String.class, title))
                .isEqualTo("a".repeat(200) + "\n".repeat(55));
    }

    @Test
    void createAndUpdateProperty_whenLikeTheClientSendsIt_acceptLowercaseAndNoServices() {
        HttpHeaders auth = authenticate(createOwner());
        String title = "Cliente " + UUID.randomUUID();
        MultiValueMap<String, Object> form = propertyForm(title);
        form.set("category", "guest_house");
        form.set("subCategory", "swimming_pool");
        form.set("services", "");

        assertThat(send(HttpMethod.POST, PROPERTIES, auth, form).getStatusCode()).isEqualTo(HttpStatus.CREATED);
        String id = jdbcTemplate.queryForObject("select id from property where title = ?", String.class, title);
        form.set("category", "house");
        form.set("services", "wifi,kitchen");
        assertThat(send(HttpMethod.PUT, PROPERTIES + "/" + id, auth, form).getStatusCode()).isEqualTo(HttpStatus.OK);

        assertThat(count("property where id = ? and category = 'HOUSE' and sub_category = 'SWIMMING_POOL'", id)).isOne();
        assertThat(count("property_service_types where property_id = ?", id)).isEqualTo(2);
    }

    static Stream<List<byte[]>> invalidImages() {
        return Stream.of(
                List.of(new byte[0]),
                Collections.nCopies(11, jpeg(10)),
                List.of(jpeg(10), jpeg(MAX_IMAGE_BYTES + 1)));
    }

    @ParameterizedTest
    @MethodSource("invalidImages")
    void createProperty_whenImagesAreEmptyTooManyOrTooBig_returns400AndStoresNothing(List<byte[]> images) {
        Integer imagesBefore = count("image");
        String title = "Fotos " + UUID.randomUUID();
        MultiValueMap<String, Object> form = propertyForm(title);
        form.remove("images");
        images.forEach(content -> form.add("images", file(content)));

        assertInvalid(create(form), "images");
        assertThat(count("property where title = ?", title)).isZero();
        assertThat(count("image")).isEqualTo(imagesBefore);
    }

    @Test
    void images_whenAtTheLimit_areAcceptedAndABiggerReplacementReturns400() {
        HttpHeaders auth = authenticate(createOwner());
        String title = "Límite " + UUID.randomUUID();
        MultiValueMap<String, Object> form = propertyForm(title);
        form.remove("images");
        form.add("images", file(jpeg(MAX_IMAGE_BYTES)));
        for (int i = 0; i < 9; i++) {
            form.add("images", file(jpeg(10)));
        }

        assertThat(send(HttpMethod.POST, PROPERTIES, auth, form).getStatusCode()).isEqualTo(HttpStatus.CREATED);
        List<String> ids = jdbcTemplate.queryForList("select i.id from image i join property p "
                + "on i.property_id = p.id where p.title = ?", String.class, title);
        assertThat(ids).hasSize(10);

        for (byte[] content : List.of(jpeg(MAX_IMAGE_BYTES + 1), new byte[0])) {
            MultiValueMap<String, Object> replacement = new LinkedMultiValueMap<>();
            replacement.add("file", file(content));
            assertInvalid(send(HttpMethod.PUT, "/v1/api/img/" + ids.get(0), auth, replacement), "file");
        }
    }

    @Test
    void createProperty_whenListUsesIndexedNames_returns400WithThatField() {
        MultiValueMap<String, Object> form = propertyForm("Índices " + UUID.randomUUID());
        form.remove("services");
        form.add("services[0]", "wifi");

        assertInvalid(create(form), "services");
    }

    @ParameterizedTest
    @ValueSource(strings = {"services[1]", "services[]", "services[300]", "services[", "services[x]", "services[-1]", "keptImageIds[0]"})
    void property_whenAListNameHasAnyIndex_returns400WithThatField(String name) {
        HttpHeaders auth = authenticate(createOwner());
        String title = "Índice " + UUID.randomUUID();
        assertThat(send(HttpMethod.POST, PROPERTIES, auth, propertyForm(title)).getStatusCode())
                .isEqualTo(HttpStatus.CREATED);
        String id = jdbcTemplate.queryForObject("select id from property where title = ?", String.class, title);
        MultiValueMap<String, Object> form = propertyForm("Índice " + UUID.randomUUID());
        String field = name.substring(0, name.indexOf('['));
        form.remove(field);
        form.add(name, "WIFI");

        assertInvalid(send(HttpMethod.POST, PROPERTIES, auth, form), field);
        assertInvalid(send(HttpMethod.PUT, PROPERTIES + "/" + id, auth, form), field);
    }

    @Test
    void createProperty_whenImagesUseIndexedNames_returns400WithThatField() {
        MultiValueMap<String, Object> form = propertyForm("Fotos " + UUID.randomUUID());
        form.remove("images");
        form.add("images[0]", file(jpeg(10)));

        assertInvalid(create(form), "images");
    }

    @Test
    void createProperty_whenThereAreFarTooManyImages_returns400() {
        // Según la versión, Tomcat corta en 50 partes antes de llegar a la validación.
        MultiValueMap<String, Object> form = propertyForm("Muchas " + UUID.randomUUID());
        for (int i = 0; i < 60; i++) {
            form.add("images", file(jpeg(10)));
        }

        assertBadRequest(create(form));
    }

    @Test
    void createProperty_whenMultipartIsMalformed_returns400() {
        HttpHeaders headers = authenticate(createOwner());
        headers.set(HttpHeaders.CONTENT_TYPE, MediaType.MULTIPART_FORM_DATA_VALUE);

        assertBadRequest(restTemplate.exchange(PROPERTIES, HttpMethod.POST,
                new HttpEntity<>("sin boundary".getBytes(), headers), JsonNode.class));
    }

    private void assertRejectedOnCreateAndUpdate(String field, String value) {
        HttpHeaders auth = authenticate(createOwner());
        String original = "Original " + UUID.randomUUID();
        assertThat(send(HttpMethod.POST, PROPERTIES, auth, propertyForm(original)).getStatusCode())
                .isEqualTo(HttpStatus.CREATED);
        String id = jdbcTemplate.queryForObject("select id from property where title = ?", String.class, original);
        Integer before = count("property");
        MultiValueMap<String, Object> form = propertyForm("Rechazada " + UUID.randomUUID());
        form.set(field, value);

        assertInvalid(send(HttpMethod.POST, PROPERTIES, auth, form), field);
        assertInvalid(send(HttpMethod.PUT, PROPERTIES + "/" + id, auth, form), field);

        assertThat(count("property")).isEqualTo(before);
        assertThat(count("property where id = ? and title = ?", id, original)).isOne();
    }

    private void assertBadRequest(ResponseEntity<JsonNode> response) {
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON);
    }

    private void assertInvalid(ResponseEntity<JsonNode> response, String... fields) {
        assertBadRequest(response);
        JsonNode errors = response.getBody().path("errors");
        assertThat(errors.propertyNames()).containsExactlyInAnyOrder(fields);
        // Los mensajes son para quien usa la API: ni vacíos ni con clases internas.
        assertThat(errors).allSatisfy(message -> assertThat(message.asString()).isNotBlank().doesNotContain("java"));
    }

    private Map<String, String> registration() {
        return new HashMap<>(Map.of("username", UUID.randomUUID() + "@validation.test", "password", "Test1234!",
                "firstname", "Ana", "lastname", "Test", "country", "Argentina", "role", "OWNER"));
    }

    private MultiValueMap<String, Object> propertyForm(String title) {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("title", title);
        form.add("category", "APARTMENT");
        form.add("subCategory", "URBAN");
        form.add("description", "Validation test");
        form.add("value", "100");
        form.add("active", "true");
        form.add("country", "Argentina");
        form.add("city", "Buenos Aires");
        form.add("bathroom", "1");
        form.add("bed", "1");
        form.add("bedroom", "1");
        form.add("services", "WIFI");
        form.add("images", file(jpeg(10)));
        return form;
    }

    private static byte[] jpeg(int size) {
        return Arrays.copyOf(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF}, size);
    }

    private ByteArrayResource file(byte[] content) {
        return new ByteArrayResource(content) {
            @Override public String getFilename() { return "foto.jpg"; }
        };
    }

    private ResponseEntity<JsonNode> create(MultiValueMap<String, Object> form) {
        return send(HttpMethod.POST, PROPERTIES, authenticate(createOwner()), form);
    }

    private ResponseEntity<JsonNode> send(HttpMethod method, String path, HttpHeaders auth,
                                          MultiValueMap<String, Object> form) {
        HttpHeaders headers = new HttpHeaders();
        headers.putAll(auth);
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        return restTemplate.exchange(path, method, new HttpEntity<>(form, headers), JsonNode.class);
    }

    private User createOwner() {
        return userRepository.save(User.builder().username(UUID.randomUUID() + "@validation.test")
                .password("no-se-usa").firstname("Ana").lastname("Test").role(Role.OWNER).build());
    }

    private HttpHeaders authenticate(User user) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(jwtService.getToken(user));
        return headers;
    }

    private Integer count(String fromWhere, Object... args) {
        return jdbcTemplate.queryForObject("select count(*) from " + fromWhere, Integer.class, args);
    }
}
