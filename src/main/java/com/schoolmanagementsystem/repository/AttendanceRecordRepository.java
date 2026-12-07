package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.AttendanceRecord;
import java.util.List;

public interface AttendanceRecordRepository extends ActiveRepository<AttendanceRecord> {
    List<AttendanceRecord> findAllByStudentId(Long studentId);
    List<AttendanceRecord> findAllByAttendanceSessionId(Long attendanceSessionId);
    boolean existsByAttendanceSessionIdAndStudentId(Long attendanceSessionId, Long studentId);
}
