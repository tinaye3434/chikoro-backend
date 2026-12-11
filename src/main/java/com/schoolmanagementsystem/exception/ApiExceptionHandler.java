package com.schoolmanagementsystem.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    public record ApiError(LocalDateTime timestamp, int status, String error, Object message, String path) {}

    @ExceptionHandler(NotFoundException.class)
    ResponseEntity<ApiError> notFound(NotFoundException ex, HttpServletRequest req) { return error(HttpStatus.NOT_FOUND, ex.getMessage(), req); }
    @ExceptionHandler(BusinessValidationException.class)
    ResponseEntity<ApiError> badRequest(BusinessValidationException ex, HttpServletRequest req) { return error(HttpStatus.BAD_REQUEST, ex.getMessage(), req); }
    @ExceptionHandler(ConflictException.class)
    ResponseEntity<ApiError> conflict(ConflictException ex, HttpServletRequest req) { return error(HttpStatus.CONFLICT, ex.getMessage(), req); }
    /** Signed in, allowed on this endpoint, but the target is out of the caller's office (D14). */
    @ExceptionHandler(ForbiddenException.class)
    ResponseEntity<ApiError> forbidden(ForbiddenException ex, HttpServletRequest req) { return error(HttpStatus.FORBIDDEN, ex.getMessage(), req); }
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ApiError> integrity(DataIntegrityViolationException ex, HttpServletRequest req) { return error(HttpStatus.CONFLICT, "The operation conflicts with existing data", req); }

    /** Wrong username or password: one message for both, so the API never confirms a username exists. */
    @ExceptionHandler(BadCredentialsException.class)
    ResponseEntity<ApiError> badCredentials(BadCredentialsException ex, HttpServletRequest req) { return error(HttpStatus.UNAUTHORIZED, "Invalid username or password", req); }

    /** Any other authentication failure (disabled account, missing credentials, ...). */
    @ExceptionHandler(AuthenticationException.class)
    ResponseEntity<ApiError> unauthenticated(AuthenticationException ex, HttpServletRequest req) { return error(HttpStatus.UNAUTHORIZED, "Authentication required", req); }
    @ExceptionHandler({MethodArgumentTypeMismatchException.class, IllegalArgumentException.class})
    ResponseEntity<ApiError> invalidArgument(Exception ex, HttpServletRequest req) { return error(HttpStatus.BAD_REQUEST, ex.getMessage(), req); }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> invalid(MethodArgumentNotValidException ex, HttpServletRequest req) {
        Map<String,String> fields = new LinkedHashMap<>();
        for (FieldError field : ex.getBindingResult().getFieldErrors()) fields.putIfAbsent(field.getField(), field.getDefaultMessage());
        return error(HttpStatus.BAD_REQUEST, fields, req);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiError> unreadableBody(HttpMessageNotReadableException ex, HttpServletRequest req) {
        return error(HttpStatus.BAD_REQUEST, "Malformed or unreadable request body", req);
    }

    /**
     * Catch-all, so an unexpected failure never escapes as Spring's default error body:
     * framework errors (unknown path, unsupported method, unacceptable media type, ...) keep
     * their own status, everything else is logged and reported as a {@code 500}.
     */
    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> unexpected(Exception ex, HttpServletRequest req) {
        if (ex instanceof ErrorResponse frameworkError) {
            HttpStatusCode status = frameworkError.getStatusCode();
            if (status.is5xxServerError()) log.error("{} {} failed with {}", req.getMethod(), req.getRequestURI(), status, ex);
            String detail = frameworkError.getBody().getDetail();
            return error(status, detail == null ? reason(status) : detail, req);
        }
        log.error("{} {} failed with an unexpected error", req.getMethod(), req.getRequestURI(), ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected server error", req);
    }

    private ResponseEntity<ApiError> error(HttpStatusCode status, Object message, HttpServletRequest req) {
        return ResponseEntity.status(status).body(new ApiError(LocalDateTime.now(), status.value(), reason(status), message, req.getRequestURI()));
    }

    private static String reason(HttpStatusCode status) {
        HttpStatus known = HttpStatus.resolve(status.value());
        return known == null ? "Request failed" : known.getReasonPhrase();
    }
}
