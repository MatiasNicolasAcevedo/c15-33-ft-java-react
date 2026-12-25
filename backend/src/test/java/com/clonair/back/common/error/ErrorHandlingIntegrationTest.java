package com.clonair.back.common.error;

import com.clonair.back.ApiClient;
import com.clonair.back.TestcontainersConfiguration;
import com.clonair.back.security.auth.AuthResponse;
import com.clonair.back.security.request.LoginRequest;
import com.clonair.back.security.request.RegisterRequest;
import com.clonair.back.security.jwt.JwtService;
import com.clonair.back.user.UserRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.annotation.Import;
import org.springframework.http.*;

import java.net.URI;
import java.util.List;
import java.util.UUID;
import java.util.Date;
import java.util.Base64;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import com.clonair.back.property.PropertyRepository;
import com.clonair.back.property.Property;
import com.clonair.back.user.User;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.core.io.ByteArrayResource;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
@ExtendWith(OutputCaptureExtension.class)
class ErrorHandlingIntegrationTest {
    @LocalServerPort private int port;
    private ApiClient api;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private JwtService jwtService;
    @Autowired private PropertyRepository propertyRepository;

    @BeforeEach
    void createClient() {
        api = new ApiClient(port);
    }

    @Test
    void register_whenOwner_returns201AndDuplicateReturns409() throws Exception {
        RegisterRequest request = registration("OWNER");
        ResponseEntity<AuthResponse> created = api.post(
                "/v1/api/auth/register", request, AuthResponse.class);

        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(created.getBody()).isNotNull();
        assertThat(created.getBody().getToken()).isNotBlank();
        assertProblem(api.post("/v1/api/auth/register", request, String.class),
                409, "/v1/api/auth/register");
    }

    @ParameterizedTest
    @ValueSource(strings = {"ADMIN", "INVALID"})
    void register_whenRoleRejected_returns400(String role) throws Exception {
        assertProblem(api.post("/v1/api/auth/register", registration(role), String.class),
                400, "/v1/api/auth/register");
    }

    @Test
    void login_whenBadPasswordOrUnknownUser_returnsSame401() throws Exception {
        RegisterRequest request = registration("OWNER");
        api.post("/v1/api/auth/register", request, AuthResponse.class);

        JsonNode badPassword = assertProblem(api.post("/v1/api/auth/login",
                new LoginRequest(request.getUsername(), "wrong"), String.class), 401, "/v1/api/auth/login");
        JsonNode unknownUser = assertProblem(api.post("/v1/api/auth/login",
                new LoginRequest(UUID.randomUUID() + "@missing.test", "wrong"), String.class),
                401, "/v1/api/auth/login");

        assertThat(badPassword).isEqualTo(unknownUser);
    }

    @Test
    void login_whenMalformedJson_returns400() throws Exception {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        assertProblem(api.post("/v1/api/auth/login",
                new HttpEntity<>("{broken", headers), String.class), 400, "/v1/api/auth/login");
    }

    @Test
    void protectedEndpoint_whenAnonymous_returns401() throws Exception {
        assertProblem(api.get("/v1/api/user", String.class), 401, "/v1/api/user");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/v1/api/property", "/v1/api/user", "/actuator/health"})
    void request_whenInvalidToken_returns401EvenOnPublicEndpoint(String path) throws Exception {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth("invalid.jwt.token");
        assertProblem(api.exchange(path, HttpMethod.GET, new HttpEntity<>(headers), String.class),
                401, path);
    }

    @Test
    void users_whenOwner_returns403() throws Exception {
        assertProblem(api.exchange("/v1/api/user", HttpMethod.GET,
                authenticated(registration("OWNER")), String.class), 403, "/v1/api/user");
    }

    @Test
    void propertyRead_whenAnonymous_catalogIsPublicAndMissingResourceIs404() throws Exception {
        assertThat(api.get("/v1/api/property", String.class).getStatusCode())
                .isEqualTo(HttpStatus.OK);
        assertProblem(api.get("/v1/api/property/missing", String.class),
                404, "/v1/api/property/missing");
    }

    @Test
    void userRead_whenMissing_returns404() throws Exception {
        assertProblem(api.exchange("/v1/api/user/missing", HttpMethod.GET,
                authenticated(registration("USER")), String.class), 404, "/v1/api/user/missing");
    }

    @Test
    void health_whenAnonymous_returnsOnlyUpAndOtherActuatorEndpointsAreNotExposed() throws Exception {
        ResponseEntity<String> response = api.get("/actuator/health", String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(objectMapper.readTree(response.getBody())).isEqualTo(objectMapper.readTree("{\"status\":\"UP\"}"));
        assertProblem(api.exchange("/actuator/env", HttpMethod.GET,
                authenticated(registration("OWNER")), String.class), 404, "/actuator/env");
    }

    /** Errores que arma Spring, no la app: tienen que salir con el mismo formato. */
    @Test
    void frameworkErrors_haveTheSameFieldsAsOurs() throws Exception {
        String login = "/v1/api/auth/login";
        HttpHeaders xml = new HttpHeaders();
        xml.setContentType(MediaType.APPLICATION_XML);

        assertProblem(api.get(login, String.class), 405, login);
        assertProblem(api.post(login, new HttpEntity<>("<a/>", xml), String.class), 415, login);
        assertProblem(api.get("/v1/api/property/", String.class), 404, "/v1/api/property/");
    }

    /** springdoc trae el lector de YAML, y leer un texto largo en ese formato es muy caro: la API solo habla JSON. */
    @ParameterizedTest
    @ValueSource(strings = {"application/yaml", "application/yaml;charset=UTF-8"})
    void yamlBody_whenAnonymous_returns415(String contentType) throws Exception {
        RegisterRequest user = registration("USER");
        HttpHeaders yaml = new HttpHeaders();
        yaml.setContentType(MediaType.parseMediaType(contentType));
        String register = "/v1/api/auth/register";
        String login = "/v1/api/auth/login";

        assertProblem(api.post(register, new HttpEntity<>("""
                username: %s
                password: Test1234!
                firstname: Error
                lastname: Test
                country: Argentina
                role: USER
                """.formatted(user.getUsername()), yaml), String.class), 415, register);
        assertThat(userRepository.findByUsername(user.getUsername())).isEmpty();
        assertThat(api.post(register, user, AuthResponse.class).getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertProblem(api.post(login, new HttpEntity<>("username: %s\npassword: Test1234!\n"
                .formatted(user.getUsername()), yaml), String.class), 415, login);
    }

    @Test
    void response_whenOnlyYamlIsAccepted_returns406() throws Exception {
        HttpHeaders yaml = new HttpHeaders();
        yaml.setAccept(List.of(MediaType.APPLICATION_YAML));
        assertProblem(api.exchange("/v1/api/property", HttpMethod.GET, new HttpEntity<>(yaml), String.class),
                406, "/v1/api/property");
    }

    /** Sin YAML en la API, la documentación sigue saliendo en los dos formatos. */
    @Test
    void apiDocs_areServedInJsonAndYaml() {
        assertThat(api.get("/v3/api-docs", String.class).getBody()).startsWith("{\"openapi\":");
        assertThat(api.exchange("/v3/api-docs.yaml", HttpMethod.GET,
                authenticated(registration("USER")), String.class).getBody()).startsWith("openapi:");
    }

    /** Tomcat 11 rechaza un parámetro mal codificado, y el mensaje de su excepción incluye el valor. */
    @Test
    void parameter_whenBadlyEncoded_returns400WithoutLoggingIt(CapturedOutput output) throws Exception {
        String health = "/actuator/health";
        String login = "/v1/api/auth/login";
        HttpHeaders form = new HttpHeaders();
        form.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        assertProblem(api.get(URI.create(health + "?x=%F1"), String.class), 400, health);
        assertProblem(api.post(login,
                new HttpEntity<>("username=a&password=ClaveSecreta%F1", form), String.class), 400, login);
        assertThat(output).doesNotContain("ClaveSecreta");
    }

    /** Ningún PUT, PATCH ni DELETE lee formularios: el cuerpo no se interpreta, esté bien o mal codificado. */
    @ParameterizedTest
    @ValueSource(strings = {"title=ClaveSecreta", "title=ClaveSecreta%", "title=ClaveSecreta%ZZ", "title=ClaveSecreta%F1"})
    void formBody_whenTheMethodIsNotPost_isRejectedWithoutReadingIt(String body, CapturedOutput output) throws Exception {
        String property = "/v1/api/property/missing";
        HttpHeaders form = new HttpHeaders();
        form.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        HttpHeaders owner = new HttpHeaders();
        owner.putAll(authenticated(registration("OWNER")).getHeaders());
        owner.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        assertProblem(api.exchange(property, HttpMethod.PUT, new HttpEntity<>(body, form), String.class), 401, property);
        assertProblem(api.exchange(property, HttpMethod.PUT, new HttpEntity<>(body, owner), String.class), 415, property);
        assertProblem(api.exchange(property, HttpMethod.PATCH, new HttpEntity<>(body, owner), String.class), 405, property);
        assertProblem(api.exchange(property, HttpMethod.DELETE, new HttpEntity<>(body, owner), String.class), 404, property);
        String user = "/v1/api/user/missing";
        assertProblem(api.exchange(user, HttpMethod.PUT, new HttpEntity<>(body, owner), String.class), 415, user);
        String image = "/v1/api/img/missing";
        assertProblem(api.exchange(image, HttpMethod.PUT, new HttpEntity<>(body, owner), String.class), 400, image);
        assertThat(output).doesNotContain("ClaveSecreta");
    }

    @Test
    void errorEndpoint_whenAnonymous_isNotMaskedBySecurity() throws Exception {
        assertProblem(api.get("/error", String.class), 500, "/error");
    }

    @ParameterizedTest
    @ValueSource(strings = {"expired", "no-expiration", "unknown", "no-subject", "wrong-signature"})
    void token_whenUnusable_returns401(String kind) throws Exception {
        String secret = kind.equals("wrong-signature")
                ? "YWJjZGVmZ2hpamtsbW5vcHFyc3R1dnd4eXoxMjM0NTY="
                : "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
        var builder = Jwts.builder();
        if (!kind.equals("no-expiration")) builder.expiration(new Date(kind.equals("expired") ? 1000 : 4102444800000L));
        if (!kind.equals("no-subject")) builder.subject(kind.equals("no-expiration") ? registeredUser() : "missing@token.test");
        String token = builder.signWith(Keys.hmacShaKeyFor(Base64.getDecoder().decode(secret))).compact();
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        assertProblem(api.exchange("/v1/api/property", HttpMethod.GET,
                new HttpEntity<>(headers), String.class), 401, "/v1/api/property");
    }

    @Test
    void propertyMutations_whenOwner_returns201Then204AndOtherOwnerGets403() throws Exception {
        RegisterRequest owner = registration("OWNER");
        HttpEntity<Void> ownerAuth = authenticated(owner);
        MultiValueMap<String, Object> form = propertyForm();
        HttpHeaders headers = new HttpHeaders();
        headers.putAll(ownerAuth.getHeaders());
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        ResponseEntity<String> created = api.post("/v1/api/property",
                new HttpEntity<>(form, headers), String.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        User user = userRepository.findByUsername(owner.getUsername()).orElseThrow();
        Property property = propertyRepository.findByUser(user).get(0);
        String path = "/v1/api/property/" + property.getId();
        assertProblem(api.exchange(path, HttpMethod.DELETE,
                authenticated(registration("OWNER")), String.class), 403, path);
        assertThat(propertyRepository.existsById(property.getId())).isTrue();
        ResponseEntity<String> deleted = api.exchange(path, HttpMethod.DELETE, ownerAuth, String.class);
        assertThat(deleted.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(deleted.getBody()).isNull();
        assertThat(propertyRepository.existsById(property.getId())).isFalse();
    }

    @Test
    void propertyCreate_whenUser_returnsDomain403() throws Exception {
        HttpHeaders headers = new HttpHeaders();
        headers.putAll(authenticated(registration("USER")).getHeaders());
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        assertProblem(api.post("/v1/api/property",
                new HttpEntity<>(propertyForm(), headers), String.class), 403, "/v1/api/property");
    }

    private MultiValueMap<String, Object> propertyForm() {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("title", "T-008 property");
        form.add("category", "APARTMENT");
        form.add("subCategory", "URBAN");
        form.add("description", "HTTP contract test");
        form.add("value", "100");
        form.add("active", "true");
        form.add("country", "Argentina");
        form.add("city", "Buenos Aires");
        form.add("bathroom", "1");
        form.add("bed", "1");
        form.add("bedroom", "1");
        form.add("services", "WIFI");
        form.add("images", new ByteArrayResource(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3}) {
            @Override public String getFilename() { return "test.jpg"; }
        });
        return form;
    }

    private String registeredUser() {
        RegisterRequest request = registration("USER");
        api.post("/v1/api/auth/register", request, AuthResponse.class);
        return request.getUsername();
    }

    private HttpEntity<Void> authenticated(RegisterRequest request) {
        api.post("/v1/api/auth/register", request, AuthResponse.class);
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(jwtService.getToken(userRepository.findByUsername(request.getUsername()).orElseThrow()));
        return new HttpEntity<>(headers);
    }

    private RegisterRequest registration(String role) {
        return RegisterRequest.builder().username(UUID.randomUUID() + "@errors.test")
                .password("Test1234!").firstname("Error").lastname("Test").country("Argentina").role(role).build();
    }

    private JsonNode assertProblem(ResponseEntity<String> response, int status, String path) throws Exception {
        assertThat(response.getStatusCode().value()).isEqualTo(status);
        assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON);
        JsonNode body = objectMapper.readTree(response.getBody());
        assertThat(body.path("status").asInt()).isEqualTo(status);
        assertThat(body.path("type").asString()).isEqualTo("about:blank");
        assertThat(body.path("title").asString()).isEqualTo(HttpStatus.valueOf(status).getReasonPhrase());
        assertThat(body.path("detail").asString()).isNotBlank();
        assertThat(body.path("instance").asString()).isEqualTo(path);
        assertThat(body.has("trace")).isFalse();
        assertThat(body.has("exception")).isFalse();
        return body;
    }
}
