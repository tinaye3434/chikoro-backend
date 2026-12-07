package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AttendanceSessionRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AttendanceSession;
import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.repository.AttendanceSessionRepository;
import com.schoolmanagementsystem.repository.ClassCourseRepository;
import com.schoolmanagementsystem.repository.TermRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class AttendanceSessionService
        extends BaseCrudService<AttendanceSession, ResourceResponse> {
    private final AttendanceSessionRepository sessionRepository;
    private final ClassCourseRepository classCourseRepository;
    private final TermRepository termRepository;

    public AttendanceSessionService(
            AttendanceSessionRepository sessionRepository,
            ClassCourseRepository classCourseRepository,
            TermRepository termRepository) {
        super(sessionRepository, "Attendance session");
        this.sessionRepository = sessionRepository;
        this.classCourseRepository = classCourseRepository;
        this.termRepository = termRepository;
    }

    @Transactional
    public ResourceResponse create(AttendanceSessionRequest request) {
        return save(new AttendanceSession(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, AttendanceSessionRequest request) {
        return save(requireActive(id), request);
    }

    private ResourceResponse save(
            AttendanceSession attendanceSession, AttendanceSessionRequest request) {
        ClassCourse classCourse =
                require(classCourseRepository, request.classCourseId(), "Class course");
        Term term = require(termRepository, request.termId(), "Term");
        Long courseYearId = classCourse.getClassAcademicYear().getAcademicYear().getId();
        if (!courseYearId.equals(term.getAcademicYear().getId())) {
            throw new BusinessValidationException(
                    "Term and class course must belong to the same academic year");
        }
        if (request.sessionDate().isBefore(term.getStartDate())
                || request.sessionDate().isAfter(term.getEndDate())) {
            throw new BusinessValidationException("Session date must be within term");
        }
        attendanceSession.setClassCourse(classCourse);
        attendanceSession.setTerm(term);
        attendanceSession.setSessionDate(request.sessionDate());
        return toResponse(sessionRepository.save(attendanceSession));
    }

    @Override
    protected ResourceResponse toResponse(AttendanceSession attendanceSession) {
        return EntityMapper.map(attendanceSession);
    }
}
