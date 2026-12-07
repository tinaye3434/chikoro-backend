package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record AttendanceSessionRequest(
        @NotNull Long classCourseId,
        @NotNull Long termId,
        @NotNull LocalDate sessionDate) {}
