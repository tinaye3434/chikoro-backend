package com.schoolmanagementsystem.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "class_courses", uniqueConstraints = @UniqueConstraint(name = "uk_class_year_course", columnNames = {"class_academic_year_id", "course_id"}))
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class ClassCourse extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name="class_academic_year_id", nullable = false)
    private ClassAcademicYear classAcademicYear;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    /** The staff member who teaches it; only a {@code StaffType.LECTURER} row may be assigned (D20). */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lecturer_id", nullable = false)
    private Staff lecturer;

}
