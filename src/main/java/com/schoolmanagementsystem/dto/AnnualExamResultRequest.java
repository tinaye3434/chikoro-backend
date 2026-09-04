package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.entity.Student;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Setter
@Getter
public class AnnualExamResultRequest {

    private Student student;

    private ClassCourse classCourse;

    private BigDecimal mark;

    private BigDecimal maxMark;

}
