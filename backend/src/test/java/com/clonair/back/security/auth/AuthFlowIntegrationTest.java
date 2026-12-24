package com.clonair.back.security.auth;

import com.clonair.back.TestcontainersConfiguration;
import com.clonair.back.security.jwt.JwtService;
import com.clonair.back.security.request.LoginRequest;
import com.clonair.back.security.request.RegisterRequest;
import com.clonair.back.user.Role;
import com.clonair.back.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@AutoConfigureTestRestTemplate
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
class AuthFlowIntegrationTest {

    @Autowired
    private TestRestTemplate restTemplate;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void useHttpClientThatCanRead401Bodies() {
        // HttpURLConnection intenta reintentar POST con challenge y pierde el cuerpo del 401.
        restTemplate.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());
    }

    @Test
    void register_whenOwner_returnsTokenAndPersistsEncodedPassword() {
        String username = "register-owner@example.test";

        ResponseEntity<AuthResponse> response = registerOwner(username);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getToken()).isNotBlank();
        assertThat(jwtService.getUsernameFromToken(response.getBody().getToken())).isEqualTo(username);
        var user = userRepository.findByUsername(username).orElseThrow();
        assertThat(user.getRole()).isEqualTo(Role.OWNER);
        assertThat(user.getPassword()).isNotEqualTo("Test1234!");
        assertThat(passwordEncoder.matches("Test1234!", user.getPassword())).isTrue();
    }

    @Test
    void login_whenCorrectPassword_returnsTokenAndOwnerRole() {
        String username = "login-owner@example.test";
        assertThat(registerOwner(username).getStatusCode()).isEqualTo(HttpStatus.CREATED);

        ResponseEntity<AuthResponse> response = restTemplate.postForEntity("/v1/api/auth/login",
                new LoginRequest(username, "Test1234!"), AuthResponse.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getToken()).isNotBlank();
        assertThat(jwtService.getUsernameFromToken(response.getBody().getToken())).isEqualTo(username);
        assertThat(response.getBody().getRole()).containsExactly("OWNER");
    }

    @Test
    void login_whenIncorrectPassword_isNot2xx() {
        String username = "bad-password-owner@example.test";
        assertThat(registerOwner(username).getStatusCode()).isEqualTo(HttpStatus.CREATED);

        ResponseEntity<String> response = restTemplate.postForEntity("/v1/api/auth/login",
                new LoginRequest(username, "wrong-password"), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @ParameterizedTest
    @CsvSource(nullValues = "null", value = {"+54 11 5555 1234, +54 11 5555 1234", "' ', null", "'', null", "null, null"})
    void register_whenContactIsSent_storesItAndTreatsBlankAsMissing(String sent, String stored) {
        String username = UUID.randomUUID() + "@contact.test";
        RegisterRequest request = owner(username).contact(sent).build();

        assertThat(restTemplate.postForEntity("/v1/api/auth/register", request, AuthResponse.class).getStatusCode())
                .isEqualTo(HttpStatus.CREATED);

        assertThat(userRepository.findByUsername(username).orElseThrow().getContact()).isEqualTo(stored);
    }

    private ResponseEntity<AuthResponse> registerOwner(String username) {
        return restTemplate.postForEntity("/v1/api/auth/register", owner(username).build(), AuthResponse.class);
    }

    private RegisterRequest.RegisterRequestBuilder owner(String username) {
        return RegisterRequest.builder()
                .username(username).password("Test1234!")
                .firstname("Test").lastname("Owner").country("Argentina").role("OWNER");
    }
}
