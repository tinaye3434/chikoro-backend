package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.StaffType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A member of a campus's staff: a lecturer or one of the roles that keep the school running (D20).
 *
 * <p>One row per person and one person per sign-in account ({@code uk_lecturer_user}, unchanged by the
 * rename in {@code V5}). {@link #type} says the job; {@code class_courses.lecturer_id} points at this
 * table and only a {@link StaffType#LECTURER} row may be assigned there.
 */
@Entity
@Table(name = "staff")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class Staff extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String firstName;
    private String lastName;
    private Character gender;
    private String email;
    private String phoneNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StaffType type;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "school_id", nullable = false)
    private School school;
}
