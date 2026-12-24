package com.clonair.back.security.config;

import com.clonair.back.common.error.SecurityProblemHandler;
import com.clonair.back.security.jwt.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;

/**
 * Esta clase define las reglas de seguridad, filtros, y la gestión de sesiones.
 * */
@Configuration
@EnableWebSecurity // @EnableWebSecurity: Habilita la seguridad web en la aplicación.
@RequiredArgsConstructor // Genera automáticamente un constructor que incluya todos los campos marcados como final en una clase.
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter; // Es un filtro personalizado para procesar tokens JWT.
    private final SecurityProblemHandler securityProblemHandler;
    private final AuthenticationProvider authProvider; // El proveedor de autenticación personalizado definido en ApplicationConfig.
    
    /**
     * Este método configura la seguridad en la aplicación
     * utilizando un patrón fluente (fluent API) proporcionado por Spring Security.
     * */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception { // http: Es el objeto HttpSecurity que se configura para establecer las reglas de seguridad.
        return http
                .csrf(csrf -> // Deshabilitar CSRF(Cross-Site Request Forgery) cuando se trabaja con una API REST.
                        csrf  // Ya que las aplicaciones RESTful no mantienen el estado de sesión por diseño, y CSRF se enfoca en la protección de sesiones.
                                .disable())
                .cors(Customizer.withDefaults())
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint(securityProblemHandler)
                        .accessDeniedHandler(securityProblemHandler))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(publicEndpoints()).permitAll()
                        .requestMatchers(
                                path(HttpMethod.GET, "/v1/api/user"),
                                path(HttpMethod.GET, "/v1/api/user/"),
                                path(HttpMethod.DELETE, "/v1/api/user/**"))
                        .hasAuthority("ADMIN")
                        .anyRequest().authenticated())
                .sessionManagement(sessionManager->
                        sessionManager
                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)) // La aplicación no mantendrá estados de sesión en el servidor, es común en servicios RESTful. Y cada solicitud debe incluir toda la información necesaria para su procesamiento.
                .authenticationProvider(authProvider) // Establece el proveedor de autenticación personalizado definido en ApplicationConfig.
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class) // Inserta el JwtAuthenticationFilter antes del UsernamePasswordAuthenticationFilter. Esto asegura que el filtro personalizado se ejecute antes de que Spring Security procese la autenticación basada en el nombre de usuario y contraseña.
                .build();
    }

    private RequestMatcher publicEndpoints() {
        return new OrRequestMatcher(
                // Esto cambia según los endpoints que usemos nosotros
                path(null, "/v1/api/auth/*"),
                path(null, "/error"),
                path(HttpMethod.GET, "/actuator/health"),
                path(null, "/swagger-ui/**"),
                path(null, "/v3/api-docs/**"),
                path(HttpMethod.GET, "/v1/api/property/**"),
                path(HttpMethod.GET, "/v1/api/img/**")
        );
    }

    /** Sin método ({@code null}), vale para todos. */
    private static RequestMatcher path(HttpMethod method, String pattern) {
        return PathPatternRequestMatcher.withDefaults().matcher(method, pattern);
    }

}
