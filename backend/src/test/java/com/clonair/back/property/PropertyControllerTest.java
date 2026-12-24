package com.clonair.back.property;

import com.clonair.back.reservation.ReservationService;
import com.clonair.back.security.config.SecurityConfig;
import com.clonair.back.security.jwt.JwtAuthenticationFilter;
import com.clonair.back.security.jwt.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PropertyController.class,
        properties = "spring.config.location=classpath:/application-test.properties")
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, com.clonair.back.common.error.SecurityProblemHandler.class})
class PropertyControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PropertyService propertyService;
    @MockitoBean
    private ReservationService reservationService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;
    @MockitoBean
    private AuthenticationProvider authenticationProvider;

    @Test
    void delete_whenIdProvided_delegatesAndReturns204() throws Exception {
        UserDetails userDetails = User.withUsername("testuser")
                .password("ignored")
                .roles("OWNER")
                .build();
        when(jwtService.getUsernameFromToken("x")).thenReturn("testuser");
        when(userDetailsService.loadUserByUsername("testuser")).thenReturn(userDetails);
        when(jwtService.isTokenValid("x", userDetails)).thenReturn(true);

        mockMvc.perform(delete("/v1/api/property/abc")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer x"))
                .andExpect(status().isNoContent());

        verify(propertyService).delete("abc", "Bearer x");
    }

    @Test
    void delete_whenIdMissing_doesNotCallService() throws Exception {
        mockMvc.perform(delete("/v1/api/property")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer x"))
                .andExpect(status().is4xxClientError());

        verifyNoInteractions(propertyService);
    }
}
