package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotNull;

public record StudentClassPlacementRequest(
        @NotNull Long studentEnrollmentId,
        @NotNull Long termId,
        @NotNull Long schoolClassId,
        Boolean classRepresentative) {}
