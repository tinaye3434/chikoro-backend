package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.EnrollmentStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name="student_enrollments",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_programme_enrollment_year",
                columnNames = {"programme_enrollment_id", "academic_year_id"}
        )
)
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class StudentEnrollment extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "programme_enrollment_id", nullable = false)
    private ProgrammeEnrollment programmeEnrollment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "programme_id", nullable = false)
    private Programme programme;

    /** One study record for each academic year within the programme enrollment. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "academic_year_id", nullable = false)
    private AcademicYear academicYear;

    /**
     * Decision D23: the level this student sits at in the class, per enrolment rather than per class -
     * two students of one class can be at different levels (a repeater, a transfer).
     * {@code StudentEnrollmentService} caps it at the class programme's {@code durationYears}.
     */
    @Min(1)
    @Column(nullable = false)
    private Integer studyYear;

    @Column(nullable = false)
    private LocalDate enrollmentDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EnrollmentStatus status;

}
