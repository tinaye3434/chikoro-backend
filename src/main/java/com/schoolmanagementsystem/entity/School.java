package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.StatusEnum;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name="schools")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder

public class School extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String email;
    private String phoneNumber;
    private String address;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusEnum status;

}
