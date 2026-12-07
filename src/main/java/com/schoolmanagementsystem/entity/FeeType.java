package com.schoolmanagementsystem.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "fee_types", uniqueConstraints = @UniqueConstraint(name = "uk_fee_type_code", columnNames = "code"))
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class FeeType extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String code;
    private String name;
}
