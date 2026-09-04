package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class AcademicYearRequest {

    @NotNull(message = "Name can not be null")
    private String name;

    @NotNull(message = "Start Date can not be null")
    private LocalDate startDate;

    @NotNull(message = "End Date can not be null")
    private LocalDate endDate;
}
