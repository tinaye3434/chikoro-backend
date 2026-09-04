package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.ResultStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "annual_exam_results")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class AnnualExamResult extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "class_course_id", nullable = false)
    private ClassCourse classCourse;

    private BigDecimal mark;
    private BigDecimal maxMark;

    @Enumerated(EnumType.STRING)
    private ResultStatus status;

}
