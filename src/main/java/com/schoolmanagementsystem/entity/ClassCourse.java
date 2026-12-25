package com.schoolmanagementsystem.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "class_courses", uniqueConstraints = @UniqueConstraint(name = "uk_class_term_course", columnNames = {"school_class_id", "term_id", "course_id"}))
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class ClassCourse extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Decision D24: an offering is one course taught to one class; the year lives on the session. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name="school_class_id", nullable = false)
    private SchoolClass schoolClass;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "term_id", nullable = false)
    private Term term;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    /** The staff member who teaches it; only a {@code StaffType.LECTURER} row may be assigned (D20). */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lecturer_id", nullable = false)
    private Staff lecturer;

}
