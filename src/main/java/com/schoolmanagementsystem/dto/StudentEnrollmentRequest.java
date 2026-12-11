package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.EnrollmentStatus;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/**
 * One enrolment. {@code classRepresentative} is D17's extra duty: the student fills the attendance
 * register of this class year, and at most one active enrolment per class year may carry it. Omitted
 * means "not a representative", so the class-rep screens are opt-in per enrolment.
 */
public record StudentEnrollmentRequest(
        @NotNull Long studentId,
        @NotNull Long classAcademicYearId,
        LocalDate enrollmentDate,
        EnrollmentStatus status,
        Boolean classRepresentative) {

    /** An enrolment that does not make its student a class representative - the common case. */
    public StudentEnrollmentRequest(
            Long studentId,
            Long classAcademicYearId,
            LocalDate enrollmentDate,
            EnrollmentStatus status) {
        this(studentId, classAcademicYearId, enrollmentDate, status, null);
    }
}