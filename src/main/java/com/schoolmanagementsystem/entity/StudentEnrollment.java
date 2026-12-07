package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.EnrollmentStatus;
import jakarta.persistence.*;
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

    @Column(nullable = false)
    private LocalDate enrollmentDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EnrollmentStatus status;
}
