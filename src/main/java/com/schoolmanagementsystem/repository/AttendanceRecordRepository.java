package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.AttendanceRecord;
import java.util.List;
import java.time.LocalDate;

public interface AttendanceRecordRepository extends ActiveRepository<AttendanceRecord> {
    List<AttendanceRecord> findAllByStudentId(Long studentId);
    List<AttendanceRecord> findAllByAttendanceSessionId(Long attendanceSessionId);
    boolean existsByAttendanceSessionIdAndStudentId(Long attendanceSessionId, Long studentId);
    boolean existsByStudentIdAndAttendanceSessionClassCourseSchoolClassIdAndAttendanceSessionSessionDateGreaterThanEqualAndActiveTrue(
            Long studentId, Long classId, LocalDate date);
}
