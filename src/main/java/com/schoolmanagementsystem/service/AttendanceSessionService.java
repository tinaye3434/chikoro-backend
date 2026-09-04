package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AttendanceSessionRequest;
import com.schoolmanagementsystem.entity.AttendanceSession;
import com.schoolmanagementsystem.repository.AttendanceSessionRepository;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AttendanceSessionService {

    private AttendanceSessionRepository attendanceSessionRepository;

    public AttendanceSessionService(AttendanceSessionRepository attendanceSessionRepository) {
        this.attendanceSessionRepository = attendanceSessionRepository;
    }

    public AttendanceSession getAttendanceRecordById(Long id) {
        return attendanceSessionRepository.findById(id).orElseThrow(
                ()-> new RuntimeException("Session not found"));
    }

    public AttendanceSession create(AttendanceSessionRequest request) {
        AttendanceSession attendanceSession = new AttendanceSession();
        attendanceSession.setTerm(request.getTerm());
        attendanceSession.setSessionDate(request.getSessionDate());
        attendanceSession.setClassCourse(request.getClassCourse());
        return attendanceSessionRepository.save(attendanceSession);
    }

    public AttendanceSession update(Long id, AttendanceSessionRequest request) {
        AttendanceSession attendanceSession = attendanceSessionRepository.findById(id).orElseThrow(
                ()-> new RuntimeException("Session not found")
        );
        attendanceSession.setTerm(request.getTerm());
        attendanceSession.setSessionDate(request.getSessionDate());
        attendanceSession.setClassCourse(request.getClassCourse());
        return attendanceSessionRepository.save(attendanceSession);

    }
}
