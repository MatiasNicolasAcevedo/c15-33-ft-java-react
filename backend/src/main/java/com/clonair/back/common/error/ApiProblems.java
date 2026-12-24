package com.clonair.back.common.error;

import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;

public final class ApiProblems {
    public static final String UNAUTHORIZED_DETAIL = "Authentication is required or credentials are invalid";
    public static final String FORBIDDEN_DETAIL = "You do not have permission to perform this action";
    public static final String INVALID_FIELDS_DETAIL = "Hay datos inválidos";
    public static final String INTERNAL_DETAIL = "An unexpected error occurred";

    private static final URI BLANK_TYPE = URI.create("about:blank");

    private ApiProblems() {}

    public static ProblemDetail create(HttpStatus status, String detail, String path) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        return withDefaults(problem, path);
    }

    /** Desde Spring 7.1, {@code type} e {@code instance} no salen en la respuesta si nadie los define. */
    static ProblemDetail withDefaults(ProblemDetail problem, String path) {
        if (problem.getType() == null) {
            problem.setType(BLANK_TYPE);
        }
        if (problem.getInstance() == null) {
            problem.setInstance(URI.create(path));
        }
        return problem;
    }
}
