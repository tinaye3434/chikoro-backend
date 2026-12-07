package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.ResultStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "coursework_results", uniqueConstraints = @UniqueConstraint(name = "uk_coursework_student_course_term", columnNames = {"student_id", "class_course_id", "term_id"}))
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class CourseworkResult extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "class_course_id", nullable = false)
    private ClassCourse classCourse;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "term_id", nullable = false)
    private Term term;

    @Column(nullable = false)
    private BigDecimal mark;
    @Column(nullable = false)
    private BigDecimal maxMark;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ResultStatus status;
}
