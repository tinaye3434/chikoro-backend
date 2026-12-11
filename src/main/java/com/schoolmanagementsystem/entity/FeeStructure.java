package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.CurrencyEnum;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * The national price list (decision D13): one amount per fee type and currency for the whole country,
 * so there is no school and the pair is unique.
 */
@Entity
@Table(name = "fee_structure", uniqueConstraints = @UniqueConstraint(name = "uk_fee_structure_type_currency", columnNames = {"fee_type_id", "currency"}))
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor

public class FeeStructure extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fee_type_id", nullable = false)
    private FeeType feeType;

    @Column(nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CurrencyEnum currency;
}