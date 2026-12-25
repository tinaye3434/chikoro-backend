package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.ResultStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "annual_exam_results", uniqueConstraints = @UniqueConstraint(name = "uk_annual_enrollment_course", columnNames = {"student_enrollment_id", "course_id"}))
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class AnnualExamResult extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_enrollment_id", nullable = false)
    private StudentEnrollment studentEnrollment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(nullable = false)
    private BigDecimal mark;
    @Column(nullable = false)
    private BigDecimal maxMark;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ResultStatus status;

}
