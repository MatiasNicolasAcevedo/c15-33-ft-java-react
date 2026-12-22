package com.clonair.back.property;

import com.clonair.back.TestcontainersConfiguration;
import com.clonair.back.security.auth.AuthResponse;
import com.clonair.back.security.request.LoginRequest;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import com.clonair.back.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Efectos en la base de crear, editar y borrar propiedades y usuarios por HTTP. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import(TestcontainersConfiguration.class)
class PropertyLifecycleIntegrationTest {

    private static final String PASSWORD = "Test1234!";
    private static final String PROPERTIES = "/v1/api/property";

    @Autowired private TestRestTemplate restTemplate;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void configureHttpClient() {
        // HttpURLConnection en JDK 17 no permite leer un 401 de un POST en modo streaming.
        restTemplate.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());
    }

    @Test
    void delete_whenOwnerHasTwoProperties_keepsAccountAndOtherProperty() {
        User owner = createUser(Role.OWNER);
        HttpHeaders auth = login(owner);
        PropertyRow deleted = createProperty(auth, "Borrada");
        PropertyRow kept = createProperty(auth, "Conservada");

        ResponseEntity<String> response = restTemplate.exchange(PROPERTIES + "/" + deleted.id(),
                HttpMethod.DELETE, new HttpEntity<>(auth), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(attemptLogin(owner).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertRemoved(deleted);
        assertStored(kept, owner);
        assertThat(restTemplate.getForEntity(PROPERTIES, String.class).getBody())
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

        ResponseEntity<String> response = restTemplate.exchange("/v1/api/user/" + owner.getId(),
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

        ResponseEntity<String> response = restTemplate.exchange(PROPERTIES + "/" + edited.id(),
                HttpMethod.PUT, form(auth, "Editada"), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(jdbcTemplate.queryForObject("select title from property where id = ?",
                String.class, edited.id())).isEqualTo("Editada");
        assertStored(edited, owner);
        assertStored(other, owner);
        assertThat(attemptLogin(owner).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    private record PropertyRow(String id, String locationId, String imageId) { }

    private PropertyRow createProperty(HttpHeaders auth, String title) {
        String uniqueTitle = title + " " + UUID.randomUUID();
        ResponseEntity<String> response = restTemplate.postForEntity(
                PROPERTIES, form(auth, uniqueTitle), String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return jdbcTemplate.queryForObject("""
                select p.id, p.location_id, i.id from property p
                join image i on i.property_id = p.id where p.title = ?""",
                (row, n) -> new PropertyRow(row.getString(1), row.getString(2), row.getString(3)), uniqueTitle);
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
        form.add("images", new ByteArrayResource(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3}) {
            @Override public String getFilename() { return "test.jpg"; }
        });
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
        return restTemplate.postForEntity("/v1/api/auth/login",
                new LoginRequest(user.getUsername(), PASSWORD), AuthResponse.class);
    }
}
