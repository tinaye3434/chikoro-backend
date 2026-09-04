package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord,Long> {
    List<AttendanceRecord> findAllByStudentId(Long studentId);

    List<AttendanceRecord> findAllByAttendanceSessionId();
}
