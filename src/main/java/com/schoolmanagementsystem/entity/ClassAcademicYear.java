package com.schoolmanagementsystem.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "class_academic_years",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_class_academic_year",
                        columnNames = {"class_id", "academic_year_id"}
                ),
                @UniqueConstraint(
                        name = "uk_class_study_year",
                        columnNames = {"class_id", "study_year"}
                )
        }
)
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class ClassAcademicYear extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Min(1)
    @Column(nullable = false)
    private Integer studyYear;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "class_id", nullable = false)
    private SchoolClass schoolClass;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "academic_year_id", nullable = false)
    private AcademicYear academicYear;

    @OneToMany(mappedBy = "classAcademicYear", fetch = FetchType.LAZY)
    private List<StudentEnrollment> studentEnrollments = new ArrayList<>();

}
