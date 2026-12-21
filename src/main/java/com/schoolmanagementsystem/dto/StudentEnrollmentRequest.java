package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.EnrollmentStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/**
 * One enrolment. {@code studyYear} is D23: the level this student sits at in the class year, per
 * student - a class year can hold students at different levels (a repeater, a transfer). It is
 * {@code @NotNull @Min(1)} and may not exceed the class programme's {@code durationYears} (400).
 *
 * {@code classRepresentative} is D17's extra duty: the student fills the attendance register of this
 * class year, and at most one active enrolment per class year may carry it. Omitted means "not a
 * representative", so the class-rep screens are opt-in per enrolment.
 */
public record StudentEnrollmentRequest(
        @NotNull Long studentId,
        @NotNull Long classAcademicYearId,
        @NotNull @Min(1) Integer studyYear,
        LocalDate enrollmentDate,
        EnrollmentStatus status,
        Boolean classRepresentative) {

    /** An enrolment that does not make its student a class representative - the common case. */
    public StudentEnrollmentRequest(
            Long studentId,
            Long classAcademicYearId,
            Integer studyYear,
            LocalDate enrollmentDate,
            EnrollmentStatus status) {
        this(studentId, classAcademicYearId, studyYear, enrollmentDate, status, null);
    }
}