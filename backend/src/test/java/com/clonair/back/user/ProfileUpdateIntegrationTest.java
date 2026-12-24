package com.clonair.back.user;

import com.clonair.back.TestcontainersConfiguration;
import com.clonair.back.security.jwt.JwtService;
import tools.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** PUT /user/{id} por HTTP y contra la base: quién edita, qué se guarda y qué no se puede tocar. */
@AutoConfigureTestRestTemplate
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
class ProfileUpdateIntegrationTest {

    @Autowired private TestRestTemplate restTemplate;
    @Autowired private UserRepository userRepository;
    @Autowired private JwtService jwtService;
    @Autowired private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void configureHttpClient() {
        // HttpURLConnection en JDK 17 no permite leer un 401 en modo streaming.
        restTemplate.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());
    }

    @ParameterizedTest
    @EnumSource(Role.class)
    void update_whenSelf_returnsAndStoresTheProfile(Role role) {
        User self = createUser(role);

        ResponseEntity<JsonNode> response = update(self, self, profile());

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().get("id").asString()).isEqualTo(self.getId());
        assertThat(response.getBody().get("firstname").asString()).isEqualTo("Ñandú");
        assertThat(response.getBody().has("password")).isFalse();
        assertThat(row(self)).containsEntry("firstname", "Ñandú").containsEntry("lastname", "Nuevo")
                .containsEntry("country", "Uruguay").containsEntry("contact", "+598 99 123 456")
                .containsEntry("description", "Viajo con mi perro.");
    }

    @ParameterizedTest
    @EnumSource(Role.class)
    void update_whenAnotherUser_returns403AndChangesNothing(Role role) {
        User victim = createUser(Role.OWNER);
        Map<String, Object> before = row(victim);

        ResponseEntity<JsonNode> response = update(createUser(role), victim, profile());

        assertProblem(response, HttpStatus.FORBIDDEN);
        assertThat(row(victim)).isEqualTo(before);
    }

    @Test
    void update_whenAnonymous_returns401AndChangesNothing() {
        User victim = createUser(Role.USER);
        Map<String, Object> before = row(victim);

        assertProblem(update(null, victim, profile()), HttpStatus.UNAUTHORIZED);
        assertThat(row(victim)).isEqualTo(before);
    }

    @Test
    void update_whenIdDoesNotExist_returns403LikeAnyOtherProfile() {
        User missing = User.builder().id("missing").build();

        assertProblem(update(createUser(Role.ADMIN), missing, profile()), HttpStatus.FORBIDDEN);
    }

    @Test
    void update_whenBodyHasRoleMailPasswordOrId_ignoresThem() {
        User self = createUser(Role.USER);
        Map<String, Object> before = row(self);
        Map<String, Object> body = profile();
        body.putAll(Map.of("id", "otro", "role", "ADMIN", "username", "otro@profile.test", "password", "Otra1234!"));

        assertThat(update(self, self, body).getStatusCode()).isEqualTo(HttpStatus.OK);

        for (String column : new String[]{"id", "role", "username", "password"}) {
            assertThat(row(self)).containsEntry(column, before.get(column));
        }
    }

    @Test
    void update_whenOptionalFieldsAreMissing_clearsThem() {
        User self = createUser(Role.USER);
        Map<String, Object> body = profile();
        body.remove("contact");
        body.remove("description");

        assertThat(update(self, self, body).getStatusCode()).isEqualTo(HttpStatus.OK);

        assertThat(row(self)).containsEntry("contact", null).containsEntry("description", null);
    }

    static Stream<Arguments> invalidFields() {
        return Stream.of(
                Arguments.of("firstname", null),
                Arguments.of("firstname", "   "),
                Arguments.of("firstname", "a".repeat(256)),
                Arguments.of("lastname", null),
                Arguments.of("lastname", ""),
                Arguments.of("lastname", "a".repeat(256)),
                Arguments.of("country", null),
                Arguments.of("country", ""),
                Arguments.of("country", "a".repeat(256)),
                Arguments.of("contact", "1".repeat(31)),
                Arguments.of("description", "a".repeat(1001)));
    }

    @ParameterizedTest
    @MethodSource("invalidFields")
    void update_whenOneFieldIsInvalid_returns400WithOnlyThatField(String field, String value) {
        User self = createUser(Role.USER);
        Map<String, Object> before = row(self);
        Map<String, Object> body = profile();
        body.put(field, value);

        ResponseEntity<JsonNode> response = update(self, self, body);

        assertProblem(response, HttpStatus.BAD_REQUEST);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().get("errors").propertyNames()).containsExactly(field);
        assertThat(row(self)).isEqualTo(before);
    }

    @Test
    void update_whenValuesAreAtTheLimit_returns200() {
        User self = createUser(Role.USER);
        Map<String, Object> body = profile();
        body.putAll(Map.of("firstname", "ñ".repeat(255), "lastname", "ñ".repeat(255), "country", "ñ".repeat(255),
                "contact", "1".repeat(30), "description", "ñ".repeat(1000)));

        assertThat(update(self, self, body).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(row(self)).containsEntry("description", "ñ".repeat(1000));
    }

    private Map<String, Object> profile() {
        return new HashMap<>(Map.of("firstname", "Ñandú", "lastname", "Nuevo", "country", "Uruguay",
                "contact", "+598 99 123 456", "description", "Viajo con mi perro."));
    }

    private ResponseEntity<JsonNode> update(User caller, User target, Map<String, Object> body) {
        HttpHeaders headers = new HttpHeaders();
        if (caller != null) headers.setBearerAuth(jwtService.getToken(caller));
        return restTemplate.exchange("/v1/api/user/" + target.getId(), HttpMethod.PUT,
                new HttpEntity<>(body, headers), JsonNode.class);
    }

    private void assertProblem(ResponseEntity<JsonNode> response, HttpStatus status) {
        assertThat(response.getStatusCode()).isEqualTo(status);
        assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON);
    }

    private Map<String, Object> row(User user) {
        return jdbcTemplate.queryForMap("select * from user where id = ?", user.getId());
    }

    private User createUser(Role role) {
        return userRepository.save(User.builder().username(UUID.randomUUID() + "@profile.test").password("sin-login")
                .firstname("Ana").lastname("Prueba").country("AR").contact("contacto").description("Antes").role(role).build());
    }
}
