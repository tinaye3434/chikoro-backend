package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.AttendanceSession;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttendanceSessionRepository extends JpaRepository<AttendanceSession,Long> {
}
