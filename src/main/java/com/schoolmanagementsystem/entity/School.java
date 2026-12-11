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

    /**
     * The zonal office that supervises this school (decision D12). Nullable: rows created before the
     * zone level existed are scoped the first time a zonal administrator edits them.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "zone_id")
    private Zone zone;

}
