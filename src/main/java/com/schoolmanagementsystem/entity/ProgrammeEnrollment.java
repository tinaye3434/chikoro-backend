package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.EnrollmentStatus;
import jakarta.persistence.*;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "programme_enrollments")
@Getter
@Setter
public class ProgrammeEnrollment extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Programme programme;

    @ManyToOne(fetch = FetchType.LAZY)
    private ProgrammeEnrollment previousEnrollment;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EnrollmentStatus status;

    private LocalDate endedOn;

    @Column(nullable = false)
    private boolean reconciliationRequired;
}
