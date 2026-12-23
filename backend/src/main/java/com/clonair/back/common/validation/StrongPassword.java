package com.clonair.back.common.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.nio.charset.StandardCharsets;

/** Contraseña obligatoria, con las mismas reglas que el formulario y hasta los 72 bytes que BCrypt tiene en cuenta. */
@Constraint(validatedBy = StrongPassword.Validator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface StrongPassword {
    String message() default "debe tener al menos 8 caracteres, una mayúscula y un número, y ocupar hasta 72 bytes";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<StrongPassword, String> {
        private static final int MIN_LENGTH = 8;
        private static final int MAX_BYTES = 72;

        @Override
        public boolean isValid(String password, ConstraintValidatorContext context) {
            return password != null
                    && password.length() >= MIN_LENGTH
                    && password.getBytes(StandardCharsets.UTF_8).length <= MAX_BYTES
                    && password.chars().anyMatch(c -> c >= 'A' && c <= 'Z')
                    && password.chars().anyMatch(c -> c >= '0' && c <= '9');
        }
    }
}
