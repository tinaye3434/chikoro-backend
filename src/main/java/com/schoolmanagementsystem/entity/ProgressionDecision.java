package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.ProgressionDecisionStatus;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "progression_decisions", uniqueConstraints =
        @UniqueConstraint(name = "uk_progression_source_year", columnNames = "source_enrollment_id"))
@Getter
@Setter
public class ProgressionDecision extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "source_enrollment_id", nullable = false)
    private StudentEnrollment sourceEnrollment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "next_enrollment_id")
    private StudentEnrollment nextEnrollment;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProgressionDecisionStatus status;

    @Column(nullable = false, length = 2000)
    private String requiredCourseIds;

    private LocalDateTime reviewedAt;

    @Column(length = 1000)
    private String reviewReason;
}
