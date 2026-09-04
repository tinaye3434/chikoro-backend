package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.AttendanceRecordRequest;
import com.schoolmanagementsystem.entity.AttendanceRecord;
import com.schoolmanagementsystem.service.AttendanceRecordService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/attendance-record")
public class AttendanceRecordController {

    private final AttendanceRecordService attendanceRecordService;

    private AttendanceRecordController(AttendanceRecordService attendanceRecordService) {
        this.attendanceRecordService = attendanceRecordService;
    }

    @PostMapping
    public AttendanceRecord save(@Valid @RequestBody AttendanceRecordRequest request) {
        return attendanceRecordService.save(request);
    }

    @GetMapping
    public List<AttendanceRecord> findAll() {
        return attendanceRecordService.getAll();
    }

    @GetMapping("/{studentId}")
    public List<AttendanceRecord> findAttendanceRecordByStudentId(@PathVariable Long studentId) {
        return attendanceRecordService.getAttendanceRecordByStudentId(studentId);
    }

    @GetMapping("/{attendanceSessionId}")
    public List<AttendanceRecord> findAttendanceRecordByAttendanceSessionId(@PathVariable Long attendanceSessionId) {
        return attendanceRecordService.getAttendanceRecordByAttendanceSession(attendanceSessionId);
    }

    @GetMapping("/{id}")
    public AttendanceRecord getAttendanceRecordById(@PathVariable Long id) {
        return attendanceRecordService.getAttendanceRecordById(id);
    }

    @PutMapping("/{id}")
    public AttendanceRecord updateAttendanceRecord(@PathVariable Long id, AttendanceRecordRequest request) {
        return attendanceRecordService.updateAttendanceRecord(id, request);
    }
}
