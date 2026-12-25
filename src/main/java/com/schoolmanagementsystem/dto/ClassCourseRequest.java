package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotNull;

public record ClassCourseRequest(
        @NotNull Long schoolClassId,
        @NotNull Long termId,
        @NotNull Long courseId,
        @NotNull Long lecturerId) {}
