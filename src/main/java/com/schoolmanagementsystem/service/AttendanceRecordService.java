package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AttendanceRecordRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AttendanceRecord;
import com.schoolmanagementsystem.entity.AttendanceSession;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.AttendanceRecordRepository;
import com.schoolmanagementsystem.repository.AttendanceSessionRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class AttendanceRecordService
        extends BaseCrudService<AttendanceRecord, ResourceResponse> {
    private final AttendanceRecordRepository recordRepository;
    private final AttendanceSessionRepository sessionRepository;
    private final StudentRepository studentRepository;
    private final StudentEnrollmentRepository enrollmentRepository;

    public AttendanceRecordService(
            AttendanceRecordRepository recordRepository,
            AttendanceSessionRepository sessionRepository,
            StudentRepository studentRepository,
            StudentEnrollmentRepository enrollmentRepository) {
        super(recordRepository, "Attendance record");
        this.recordRepository = recordRepository;
        this.sessionRepository = sessionRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional
    public ResourceResponse create(AttendanceRecordRequest request) {
        ensureRecordAvailable(request.attendanceSessionId(), request.studentId(), null);
        return save(new AttendanceRecord(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, AttendanceRecordRequest request) {
        AttendanceRecord record = requireActive(id);
        ensureRecordAvailable(request.attendanceSessionId(), request.studentId(), record);
        return save(record, request);
    }

    private void ensureRecordAvailable(
            Long sessionId, Long studentId, AttendanceRecord current) {
        boolean changed = current == null
                || !current.getAttendanceSession().getId().equals(sessionId)
                || !current.getStudent().getId().equals(studentId);
        if (changed && recordRepository.existsByAttendanceSessionIdAndStudentId(
                sessionId, studentId)) {
            throw new ConflictException("Attendance already recorded for student and session");
        }
    }

    private ResourceResponse save(AttendanceRecord record, AttendanceRecordRequest request) {
        AttendanceSession session = require(
                sessionRepository, request.attendanceSessionId(), "Attendance session");
        Student student = require(studentRepository, request.studentId(), "Student");
        Long classYearId = session.getClassCourse().getClassAcademicYear().getId();
        boolean enrolled = enrollmentRepository
                .existsByStudentIdAndClassAcademicYearIdAndStatusAndActiveTrue(
                        student.getId(), classYearId, EnrollmentStatus.ENROLLED);
        if (!enrolled) {
            throw new BusinessValidationException(
                    "Student is not actively enrolled in this session's class");
        }
        record.setAttendanceSession(session);
        record.setStudent(student);
        record.setStatus(request.status());
        return toResponse(recordRepository.save(record));
    }

    @Override
    protected ResourceResponse toResponse(AttendanceRecord record) {
        return EntityMapper.map(record);
    }
}
