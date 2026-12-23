package com.clonair.back.common.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.ReportAsSingleViolation;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Mail obligatorio, con la misma regla que el formulario (algo@algo.algo, sin espacios) y hasta 255 caracteres,
 * que es lo que entra en la columna. Los largos acotados evitan que una entrada enorme haga lenta la expresión.
 */
@NotNull
@Pattern(regexp = "(?U)(?=.{1,255}$)[^\\s@]{1,255}@[^\\s@]{1,255}\\.[^\\s@]{1,255}")
@ReportAsSingleViolation
@Constraint(validatedBy = {})
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Email {
    String message() default "debe ser un mail válido de hasta 255 caracteres";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
