package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.StatusEnum;
import jakarta.persistence.*;
import lombok.*;

/**
 * A zonal office: the level between the national office and the schools it supervises (decision D12).
 * It is reference data owned by {@code NATIONAL_ADMIN}; a zonal administrator belongs to one zone.
 */
@Entity
@Table(name = "zones")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Zone extends BaseEntity {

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
