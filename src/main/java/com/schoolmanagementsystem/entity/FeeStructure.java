package com.schoolmanagementsystem.entity;

import com.schoolmanagementsystem.enums.CurrencyEnum;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "fee_structure")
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

    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    private CurrencyEnum currency;
}
