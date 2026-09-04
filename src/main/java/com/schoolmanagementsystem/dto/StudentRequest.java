package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StudentRequest {

    @NotNull(message = "Firstname is required")
    private String firstName;

    @NotNull(message = "Surname is required")
    private String surname;

    @NotNull(message = "Email is required")
    private String email;

    private String address;
    private String phoneNumber;
}
