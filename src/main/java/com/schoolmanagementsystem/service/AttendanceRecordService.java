package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AttendanceRecordRequest;
import com.schoolmanagementsystem.entity.AttendanceRecord;
import com.schoolmanagementsystem.repository.AttendanceRecordRepository;
import lombok.Getter;
import lombok.Setter;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@Setter
@Getter
public class AttendanceRecordService {

    private AttendanceRecordRepository attendanceRecordRepository;

    private AttendanceRecordService (AttendanceRecordRepository attendanceRecordRepository) {
        this.attendanceRecordRepository = attendanceRecordRepository;
    }

    public AttendanceRecord save(AttendanceRecordRequest request) {
        AttendanceRecord attendanceRecord = new AttendanceRecord();
        attendanceRecord.setAttendanceSession(request.getAttendanceSession());
        attendanceRecord.setStudent(request.getStudent());
        attendanceRecord.setStatus(request.getStatus());
        return attendanceRecordRepository.save(attendanceRecord);
    }

    public List<AttendanceRecord> getAttendanceRecordByStudentId(Long studentId) {
        return attendanceRecordRepository.findAllByStudentId(studentId);
    }

    public List<AttendanceRecord> getAttendanceRecordByAttendanceSession(Long attendanceSession) {
        return attendanceRecordRepository.findAllByAttendanceSessionId();
    }

    public AttendanceRecord getAttendanceRecordById(Long attendanceRecordId) {
        return attendanceRecordRepository.findById(attendanceRecordId).orElse(null);
    }

    public List<AttendanceRecord> getAll() {
        return attendanceRecordRepository.findAll();
    }

    public AttendanceRecord updateAttendanceRecord(Long id, AttendanceRecordRequest request) {
        AttendanceRecord attendanceRecord = attendanceRecordRepository.findById(id).orElseThrow(
                ()-> new RuntimeException("Record not found")
        );
        attendanceRecord.setAttendanceSession(request.getAttendanceSession());
        attendanceRecord.setStudent(request.getStudent());
        attendanceRecord.setStatus(request.getStatus());
        return attendanceRecordRepository.save(attendanceRecord);

    }

}
