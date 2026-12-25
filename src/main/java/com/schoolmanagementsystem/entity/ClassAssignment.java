package com.schoolmanagementsystem.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "class_assignments")
@Getter
@Setter
public class ClassAssignment extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private ProgrammeEnrollment programmeEnrollment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private SchoolClass schoolClass;

    @Column(nullable = false)
    private LocalDate startsOn;

    private LocalDate endsOn;

    @Column(nullable = false)
    private boolean classRepresentative;

    private LocalDate representativeEndsOn;
}
