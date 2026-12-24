package com.clonair.back.common.error;

import jakarta.servlet.http.HttpServletRequest;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.apache.tomcat.util.http.InvalidParameterException;
import org.apache.tomcat.util.http.fileupload.impl.FileCountLimitExceededException;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import tools.jackson.core.JacksonException;
import tools.jackson.core.exc.InputCoercionException;
import tools.jackson.databind.exc.MismatchedInputException;

@Slf4j
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {
    private static final String INVALID_FORMAT = "no tiene un formato válido";

    @ExceptionHandler(NotFoundException.class)
    public ResponseEntity<ProblemDetail> notFound(NotFoundException exception, HttpServletRequest request) {
        return problem(HttpStatus.NOT_FOUND, exception.getMessage(), request);
    }

    @ExceptionHandler(ForbiddenException.class)
    public ResponseEntity<ProblemDetail> forbidden(ForbiddenException exception, HttpServletRequest request) {
        return problem(HttpStatus.FORBIDDEN, exception.getMessage(), request);
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ProblemDetail> conflict(ConflictException exception, HttpServletRequest request) {
        return problem(HttpStatus.CONFLICT, exception.getMessage(), request);
    }

    @ExceptionHandler(BadRequestException.class)
    public ResponseEntity<ProblemDetail> badRequest(BadRequestException exception, HttpServletRequest request) {
        ProblemDetail problem = ApiProblems.create(HttpStatus.BAD_REQUEST, exception.getMessage(), request.getRequestURI());
        if (!exception.getErrors().isEmpty()) {
            problem.setProperty("errors", exception.getErrors());
        }
        return ResponseEntity.badRequest().contentType(MediaType.APPLICATION_PROBLEM_JSON).body(problem);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ProblemDetail> invalidArgument(IllegalArgumentException exception, HttpServletRequest request) {
        return problem(HttpStatus.BAD_REQUEST, "Invalid request value", request);
    }

    /** Cuerpo JSON o formulario inválido (@Valid). */
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException exception,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        for (FieldError error : exception.getFieldErrors()) {
            // Un elemento de una lista ("services[1]") se informa con el nombre del campo.
            String field = error.getField().replaceFirst("\\[.*", "");
            // El mensaje de un error de conversión nombra clases internas.
            addError(errors, field, error.isBindingFailure() ? INVALID_FORMAT : error.getDefaultMessage());
        }
        return invalidFields(errors, headers, request);
    }

    /** JSON bien formado con un valor que no se puede convertir, como la fecha "2026-13-45". */
    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException exception,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        // Con un número fuera de rango, el error es InputCoercionException. Un JSON mal formado no nombra campos.
        if (exception.getCause() instanceof JacksonException cause && !cause.getPath().isEmpty()
                && (cause instanceof MismatchedInputException || cause instanceof InputCoercionException)
                && cause.getPath().get(0).getPropertyName() != null) {
            return invalidFields(Map.of(cause.getPath().get(0).getPropertyName(), INVALID_FORMAT), headers, request);
        }
        return super.handleHttpMessageNotReadable(exception, headers, status, request);
    }

    /** Parámetro suelto inválido, como el archivo que reemplaza una imagen. */
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException exception,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        exception.getParameterValidationResults().forEach(result -> result.getResolvableErrors().forEach(
                error -> addError(errors, result.getMethodParameter().getParameterName(), error.getDefaultMessage())));
        return invalidFields(errors, headers, request);
    }

    /** Los errores que arma Spring (404, 405, 415…) salen con los mismos campos que los propios. */
    @Override
    protected ResponseEntity<Object> createResponseEntity(Object body, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        if (body instanceof ProblemDetail problem) {
            ApiProblems.withDefaults(problem, ((ServletWebRequest) request).getRequest().getRequestURI());
        }
        return super.createResponseEntity(body, headers, status, request);
    }

    // Un mensaje por campo; si hay varios queda siempre el mismo, porque el validador no garantiza el orden.
    private void addError(Map<String, String> errors, String field, String message) {
        errors.merge(field, message, (current, other) -> current.compareTo(other) <= 0 ? current : other);
    }

    private ResponseEntity<Object> invalidFields(Map<String, String> errors, HttpHeaders headers, WebRequest request) {
        ProblemDetail problem = ApiProblems.create(HttpStatus.BAD_REQUEST, ApiProblems.INVALID_FIELDS_DETAIL,
                ((ServletWebRequest) request).getRequest().getRequestURI());
        problem.setProperty("errors", errors);
        return ResponseEntity.badRequest().headers(headers).contentType(MediaType.APPLICATION_PROBLEM_JSON).body(problem);
    }

    /**
     * Subida mal formada o con más partes de las que admite Tomcat, que corta antes de la validación.
     */
    @ExceptionHandler(MultipartException.class)
    public ResponseEntity<ProblemDetail> invalidMultipart(MultipartException exception, HttpServletRequest request) {
        return problem(HttpStatus.BAD_REQUEST, "No se pudo leer la subida: está mal formada o tiene demasiados archivos", request);
    }

    /** Si lo que se pasa es el peso, 413. Spring usa la misma excepción cuando sobran partes: eso es un 400. */
    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(MaxUploadSizeExceededException exception,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (NestedExceptionUtils.getRootCause(exception) instanceof FileCountLimitExceededException) {
            ResponseEntity<ProblemDetail> response =
                    invalidMultipart(exception, ((ServletWebRequest) request).getRequest());
            return ResponseEntity.status(response.getStatusCode()).headers(response.getHeaders()).body(response.getBody());
        }
        return super.handleMaxUploadSizeExceededException(exception, headers, status, request);
    }

    /** Parámetro que Tomcat no pudo leer. No se registra la excepción: su mensaje incluye el valor, que puede ser una contraseña. */
    @ExceptionHandler(InvalidParameterException.class)
    public ResponseEntity<ProblemDetail> invalidParameter(InvalidParameterException exception, HttpServletRequest request) {
        return exception.getErrorCode() == HttpStatus.CONTENT_TOO_LARGE.value()
                ? problem(HttpStatus.CONTENT_TOO_LARGE, "El formulario es demasiado grande", request)
                : problem(HttpStatus.BAD_REQUEST, "No se pudieron leer los parámetros: están mal codificados o son demasiados", request);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ProblemDetail> unauthorized(AuthenticationException exception, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .header(HttpHeaders.WWW_AUTHENTICATE, "Bearer")
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(ApiProblems.create(HttpStatus.UNAUTHORIZED, ApiProblems.UNAUTHORIZED_DETAIL, request.getRequestURI()));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> accessDenied(AccessDeniedException exception, HttpServletRequest request) {
        return problem(HttpStatus.FORBIDDEN, ApiProblems.FORBIDDEN_DETAIL, request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> unexpected(Exception exception, HttpServletRequest request) {
        log.error("Unhandled API error at {}", request.getRequestURI(), exception);
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, ApiProblems.INTERNAL_DETAIL, request);
    }

    private ResponseEntity<ProblemDetail> problem(HttpStatus status, String detail, HttpServletRequest request) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(ApiProblems.create(status, detail, request.getRequestURI()));
    }
}
