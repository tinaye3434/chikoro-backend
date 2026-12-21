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
                name = "uk_student_class_year",
                columnNames = {"student_id", "class_academic_year_id"}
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
    @JoinColumn(name = "class_academic_year_id", nullable = false)
    private ClassAcademicYear classAcademicYear;

    /**
     * Decision D23: the level this student sits at in the class year, per student rather than per
     * class year - two students of one class year can be at different levels (a repeater, a
     * transfer). {@code StudentEnrollmentService} caps it at the class programme's
     * {@code durationYears}.
     */
    @Min(1)
    @Column(nullable = false)
    private Integer studyYear;

    @Column(nullable = false)
    private LocalDate enrollmentDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EnrollmentStatus status;

    /**
     * Decision D17: this student fills the attendance register of this class year. The {@code CLASS_REP}
     * role says <em>what</em> such an account may do, this flag says <em>whose</em> register it is - one
     * account can represent at most the class years it is enrolled in, and a class year has at most one
     * active representative (enforced by {@code StudentEnrollmentService} rather than a unique index,
     * which neither MariaDB nor H2 can express as "one TRUE per class year").
     */
    @Column(nullable = false)
    private boolean classRepresentative;
}