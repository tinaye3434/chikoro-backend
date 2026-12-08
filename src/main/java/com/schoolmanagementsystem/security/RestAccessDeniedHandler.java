package com.schoolmanagementsystem.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

/** Authenticated but not allowed: {@code 403} in the {@code ApiError} envelope. */
@Component
public class RestAccessDeniedHandler implements AccessDeniedHandler {
    static final String MESSAGE = "You do not have permission to perform this action";

    private final ApiErrorWriter apiErrorWriter;

    public RestAccessDeniedHandler(ApiErrorWriter apiErrorWriter) {
        this.apiErrorWriter = apiErrorWriter;
    }

    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException exception) throws IOException {
        apiErrorWriter.write(response, HttpStatus.FORBIDDEN, MESSAGE, request.getRequestURI());
    }
}
