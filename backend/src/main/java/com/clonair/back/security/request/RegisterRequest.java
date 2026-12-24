package com.clonair.back.security.request;

import com.clonair.back.common.validation.Email;
import com.clonair.back.common.validation.StrongPassword;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Este DTO se utiliza cuando el cliente envía una solicitud para registrar un nuevo usuario.
 * El controlador AuthController utiliza este objeto para deserializar los datos proporcionados por el cliente
 * y se pasa al servicio de autenticación (AuthService) para crear un nuevo usuario en la base de datos.
 * */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class RegisterRequest {

    @Email
    String username;

    @StrongPassword
    String password;

    @NotBlank(message = "es obligatorio")
    @Size(max = 255, message = "admite hasta {max} caracteres")
    String firstname;

    @NotBlank(message = "es obligatorio")
    @Size(max = 255, message = "admite hasta {max} caracteres")
    String lastname;

    @NotBlank(message = "es obligatorio")
    @Size(max = 255, message = "admite hasta {max} caracteres")
    String country;

    @NotNull(message = "es obligatorio")
    @Pattern(regexp = "USER|OWNER", message = "debe ser USER u OWNER")
    String role;

    // Opcional también para un OWNER: el formulario se lo pide, pero los scripts crean cuentas sin teléfono.
    @Size(max = 30, message = "admite hasta {max} caracteres")
    String contact;

}

