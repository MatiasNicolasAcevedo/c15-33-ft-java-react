package com.clonair.back.security.utils;

import com.clonair.back.user.User;
import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;

public class Utils {

    public static UserDetails obtenerUserDetails() {
        // Obtener los UserDetails del contexto de seguridad
        return (UserDetails) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    /** Usuario autenticado, o vacío si el request es anónimo. */
    public static Optional<User> obtenerUsuarioActual() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getPrincipal() instanceof User user
                ? Optional.of(user)
                : Optional.empty();
    }

    public static User obtenerUsuarioDesdeUserDetails(UserDetails userDetails) {
        if (userDetails != null && userDetails instanceof User) {
            return (User) userDetails; // Si userDetails es una instancia de tu clase User, haz el cast
        }
        return null;
    }
}
