package com.schoolmanagementsystem.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * The school year is national reference data (decision D13): every school follows the same calendar,
 * so there is no school and the name is unique across the country.
 */
@Entity
@Table(name = "academic_years",
        uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_academic_year_name",
                columnNames = {"name"}
        )
        }
)
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class AcademicYear extends  BaseEntity{

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private LocalDate startDate;

    private LocalDate endDate;

    @OneToMany(mappedBy = "academicYear", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Term> terms = new ArrayList<>();

}