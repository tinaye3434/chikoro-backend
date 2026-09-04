package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.entity.Term;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Setter
@Getter
public class AttendanceSessionRequest {

    private ClassCourse classCourse;

    private Term term;

    private LocalDate sessionDate;
}
