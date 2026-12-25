package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AttendanceRecordRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AttendanceRecord;
import com.schoolmanagementsystem.entity.AttendanceSession;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.exception.ForbiddenException;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.security.CurrentUsers;
import java.time.LocalDate;
import com.schoolmanagementsystem.repository.AttendanceRecordRepository;
import com.schoolmanagementsystem.repository.AttendanceSessionRepository;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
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
    private final ClassAssignmentRepository assignmentRepository;

    public AttendanceRecordService(
            AttendanceRecordRepository recordRepository,
            AttendanceSessionRepository sessionRepository,
            StudentRepository studentRepository,
            ClassAssignmentRepository assignmentRepository) {
        super(recordRepository, "Attendance record");
        this.recordRepository = recordRepository;
        this.sessionRepository = sessionRepository;
        this.studentRepository = studentRepository;
        this.assignmentRepository = assignmentRepository;
    }

    @Transactional
    public ResourceResponse create(AttendanceRecordRequest request) {
        ensureRecordAvailable(request.attendanceSessionId(), request.studentId(), null);
        return save(new AttendanceRecord(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, AttendanceRecordRequest request) {
        AttendanceRecord record = requireActive(id);
        requireRepresentativeScope(record.getAttendanceSession());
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
        requireRepresentativeScope(session);
        boolean enrolled = assignmentRepository.studentWasInClassOn(
                student.getId(),
                session.getClassCourse().getSchoolClass().getId(),
                session.getSessionDate(),
                session.getClassCourse().getTerm().getAcademicYear().getId());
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
    @Transactional
    public void delete(Long id) {
        requireRepresentativeScope(requireActive(id).getAttendanceSession());
        super.delete(id);
    }

    private void requireRepresentativeScope(AttendanceSession session) {
        CurrentUsers.principal().filter(user -> user.role() == RoleEnum.CLASS_REP).ifPresent(user -> {
            Long classId = session.getClassCourse().getSchoolClass().getId();
            if (user.studentId() == null || assignmentRepository.findRepresentedByStudentOn(
                    user.studentId(), LocalDate.now()).stream().noneMatch(a -> a.getSchoolClass().getId().equals(classId))) {
                throw new ForbiddenException("A class representative records attendance for their current class");
            }
        });
    }

    @Override
    protected ResourceResponse toResponse(AttendanceRecord record) {
        return EntityMapper.map(record);
    }
}
