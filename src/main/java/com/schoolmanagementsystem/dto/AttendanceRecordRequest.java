package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotNull;

public record AttendanceRecordRequest(
        @NotNull Long attendanceSessionId,
        @NotNull Long studentId,
        @NotNull Boolean status) {}
