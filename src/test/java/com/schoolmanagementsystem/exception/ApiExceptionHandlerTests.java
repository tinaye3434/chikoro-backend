package com.schoolmanagementsystem.exception;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The catch-all branch of {@link ApiExceptionHandler}: an unexpected failure becomes the documented body. */
class ApiExceptionHandlerTests {
    /** Non-static on purpose: Spring's component scan skips inner classes, so it never joins a real context. */
    @RestController
    class FailingController {
        @GetMapping("/api/boom")
        void boom() {
            throw new IllegalStateException("connection string leaked: jdbc:mariadb://secret");
        }
    }

    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new FailingController())
            .setControllerAdvice(new ApiExceptionHandler())
            .build();

    @Test
    void reportsUnexpectedFailuresInTheApiErrorEnvelopeWithoutLeakingTheCause() throws Exception {
        mvc.perform(get("/api/boom"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.error").value("Internal Server Error"))
                .andExpect(jsonPath("$.message").value("Unexpected server error"))
                .andExpect(jsonPath("$.path").value("/api/boom"))
                .andExpect(jsonPath("$.timestamp").exists());
    }
}
