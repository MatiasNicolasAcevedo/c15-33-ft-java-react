package com.clonair.back.common.error;

import java.util.Map;
import lombok.Getter;

@Getter
public class BadRequestException extends RuntimeException {
    /** Un mensaje por campo, como los de @Valid. Vacío si el problema no es de un campo. */
    private final Map<String, String> errors;

    public BadRequestException(String message) {
        super(message);
        this.errors = Map.of();
    }

    public BadRequestException(Map<String, String> errors) {
        super(ApiProblems.INVALID_FIELDS_DETAIL);
        this.errors = Map.copyOf(errors);
    }
}
