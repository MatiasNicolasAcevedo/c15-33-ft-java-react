package com.clonair.back.security;

import com.clonair.back.TestcontainersConfiguration;
import com.clonair.back.property.Property;
import com.clonair.back.property.PropertyRepository;
import com.clonair.back.security.auth.AuthResponse;
import com.clonair.back.security.request.LoginRequest;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import com.clonair.back.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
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
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Qué datos de usuarios y propiedades ve cada quien, por HTTP y contra la base. */
@AutoConfigureTestRestTemplate
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
class DataExposureIntegrationTest {

    private static final String PASSWORD = "Test1234!";
    private static final String PROPERTIES = "/v1/api/property";
    private static final String USERS = "/v1/api/user";

    @Autowired private TestRestTemplate restTemplate;
    @Autowired private UserRepository userRepository;
    @Autowired private PropertyRepository propertyRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @BeforeEach
    void configureHttpClient() {
        // HttpURLConnection en JDK 17 no permite leer un 401 de un POST en modo streaming.
        restTemplate.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());
    }

    @Test
    void propertyReads_whenAnonymous_showHostNameAndNotEmail() {
        User owner = createUser(Role.OWNER);
        Property property = createProperty(owner, true);

        for (String path : propertyPaths(property)) {
            ResponseEntity<String> response = get(path, new HttpHeaders());

            assertThat(response.getStatusCode()).as(path).isEqualTo(HttpStatus.OK);
            assertThat(response.getBody()).as(path)
                    .contains(property.getId(), "\"hostName\":\"Anfitriona\"")
                    .doesNotContain(owner.getUsername(), "\"username\"", owner.getLastname());
        }
    }

    @Test
    void inactiveProperty_whenAnonymousOrAnotherUser_isHidden() {
        Property property = createProperty(createUser(Role.OWNER), false);

        for (HttpHeaders viewer : List.of(new HttpHeaders(),
                login(createUser(Role.USER)), login(createUser(Role.OWNER)))) {
            assertThat(get(PROPERTIES, viewer).getBody()).doesNotContain(property.getId());
            assertThat(get(PROPERTIES + "/user/" + property.getUser().getId(), viewer).getBody())
                    .doesNotContain(property.getId());
            assertProblem(get(PROPERTIES + "/" + property.getId(), viewer), HttpStatus.NOT_FOUND);
        }
    }

    @Test
    void inactiveProperty_whenOwnerOrAdmin_isVisible() {
        User owner = createUser(Role.OWNER);
        Property property = createProperty(owner, false);

        for (User viewer : List.of(owner, createUser(Role.ADMIN))) {
            HttpHeaders auth = login(viewer);
            for (String path : propertyPaths(property)) {
                ResponseEntity<String> response = get(path, auth);

                assertThat(response.getStatusCode()).as(path).isEqualTo(HttpStatus.OK);
                assertThat(response.getBody()).as(path).contains(property.getId());
            }
        }
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"USER", "OWNER"})
    void profile_whenAnotherUser_returns403WithoutData(Role role) {
        User victim = createUser(Role.OWNER);
        HttpHeaders caller = login(createUser(role));

        for (String path : profilePaths(victim)) {
            ResponseEntity<String> response = get(path, caller);

            assertProblem(response, HttpStatus.FORBIDDEN);
            assertThat(response.getBody()).doesNotContain(victim.getContact(), victim.getLastname());
        }
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"USER", "OWNER"})
    void profile_whenSelf_returnsOwnData(Role role) {
        User self = createUser(role);
        HttpHeaders auth = login(self);

        for (String path : profilePaths(self)) {
            ResponseEntity<String> response = get(path, auth);

            assertThat(response.getStatusCode()).as(path).isEqualTo(HttpStatus.OK);
            assertThat(response.getBody()).contains(self.getId(), self.getUsername(), self.getContact());
        }
        // MySQL no distingue mayúsculas: quien escribe así su mail al ingresar sigue viendo su perfil.
        assertThat(get(USERS + "/username/" + self.getUsername().toUpperCase(), auth).getStatusCode())
                .isEqualTo(HttpStatus.OK);
    }

    @Test
    void profile_whenAdmin_returnsAnyUserAnd404WhenMissing() {
        User other = createUser(Role.USER);
        HttpHeaders admin = login(createUser(Role.ADMIN));

        for (String path : profilePaths(other)) {
            ResponseEntity<String> response = get(path, admin);

            assertThat(response.getStatusCode()).as(path).isEqualTo(HttpStatus.OK);
            assertThat(response.getBody()).contains(other.getUsername(), other.getContact());
        }
        assertProblem(get(USERS + "/missing", admin), HttpStatus.NOT_FOUND);
    }

    private List<String> propertyPaths(Property property) {
        return List.of(PROPERTIES, PROPERTIES + "/" + property.getId(),
                PROPERTIES + "/user/" + property.getUser().getId());
    }

    private List<String> profilePaths(User user) {
        return List.of(USERS + "/" + user.getId(), USERS + "/username/" + user.getUsername());
    }

    private ResponseEntity<String> get(String path, HttpHeaders headers) {
        return restTemplate.exchange(path, HttpMethod.GET, new HttpEntity<>(headers), String.class);
    }

    private void assertProblem(ResponseEntity<String> response, HttpStatus status) {
        assertThat(response.getStatusCode()).isEqualTo(status);
        assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON);
    }

    private Property createProperty(User owner, boolean active) {
        Property property = new Property();
        property.setTitle("Data exposure test");
        property.setActive(active);
        property.setUser(owner);
        property.setImages(List.of());
        return propertyRepository.save(property);
    }

    private User createUser(Role role) {
        String unique = UUID.randomUUID().toString();
        return userRepository.save(User.builder()
                .username(unique + "@exposure.test")
                .password(passwordEncoder.encode(PASSWORD))
                .firstname("Anfitriona").lastname("Apellido-" + unique)
                .contact("contacto-" + unique).role(role).build());
    }

    private HttpHeaders login(User user) {
        ResponseEntity<AuthResponse> login = restTemplate.postForEntity("/v1/api/auth/login",
                new LoginRequest(user.getUsername(), PASSWORD), AuthResponse.class);
        assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(login.getBody()).isNotNull();
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(login.getBody().getToken());
        return headers;
    }
}
