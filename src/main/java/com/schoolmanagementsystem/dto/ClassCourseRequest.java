package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotNull;

public record ClassCourseRequest(
        @NotNull Long classAcademicYearId,
        @NotNull Long courseId,
        @NotNull Long lecturerId) {}
