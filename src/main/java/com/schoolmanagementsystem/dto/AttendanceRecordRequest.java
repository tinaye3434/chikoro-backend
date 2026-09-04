package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.entity.AttendanceSession;
import com.schoolmanagementsystem.entity.Student;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class AttendanceRecordRequest {

    private AttendanceSession attendanceSession;

    private Student student;

    private Boolean status;

}
