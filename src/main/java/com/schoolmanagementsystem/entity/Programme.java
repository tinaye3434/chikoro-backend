package com.schoolmanagementsystem.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "programmes", uniqueConstraints = @UniqueConstraint(name = "uk_programme_code", columnNames = "code"))
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class Programme extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String code;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private Integer durationYears;

    @OneToMany(mappedBy = "programme")
    private List<SchoolClass> classes = new ArrayList<>();

}
