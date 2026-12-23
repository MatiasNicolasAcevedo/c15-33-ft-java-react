package com.clonair.back.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Datos del perfil que cambia su dueño. El rol, el mail y la contraseña no se editan por acá. */
public record UserRequest(
        @NotBlank(message = "es obligatorio")
        @Size(max = 255, message = "admite hasta {max} caracteres")
        String firstname,

        @NotBlank(message = "es obligatorio")
        @Size(max = 255, message = "admite hasta {max} caracteres")
        String lastname,

        @NotBlank(message = "es obligatorio")
        @Size(max = 255, message = "admite hasta {max} caracteres")
        String country,

        @Size(max = 30, message = "admite hasta {max} caracteres")
        String contact,

        @Size(max = 1000, message = "admite hasta {max} caracteres")
        String description
) { }
