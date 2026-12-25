package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AttendanceSessionRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AttendanceSession;
import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.repository.AttendanceSessionRepository;
import com.schoolmanagementsystem.repository.ClassCourseRepository;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class AttendanceSessionService
        extends BaseCrudService<AttendanceSession, ResourceResponse> {
    private final AttendanceSessionRepository sessionRepository;
    private final ClassCourseRepository classCourseRepository;
    private final ClassAssignmentRepository assignments;

    public AttendanceSessionService(
            AttendanceSessionRepository sessionRepository,
            ClassCourseRepository classCourseRepository, ClassAssignmentRepository assignments) {
        super(sessionRepository, "Attendance session");
        this.sessionRepository = sessionRepository;
        this.classCourseRepository = classCourseRepository;
        this.assignments = assignments;
    }

    @Transactional(readOnly = true)
    public List<RosterStudent> roster(Long id) {
        AttendanceSession session = requireActive(id);
        ClassCourse offering = session.getClassCourse();
        var schoolClass = offering.getSchoolClass();
        var date = session.getSessionDate();
        return assignments.findOverlappingTerm(schoolClass.getSchool().getId(),
                        offering.getTerm().getAcademicYear().getId(), date, date).stream()
                .filter(a -> a.getSchoolClass().getId().equals(schoolClass.getId()))
                .map(a -> a.getProgrammeEnrollment().getStudent())
                .map(student -> new RosterStudent(student.getId(), student.getStudentNumber() + " "
                        + student.getFirstName() + " " + student.getSurname()))
                .distinct().sorted(Comparator.comparing(RosterStudent::label)).toList();
    }

    public record RosterStudent(Long id, String label) {}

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
        var term = classCourse.getTerm();
        // D24: an offering carries no academic year, so the term alone says which year a session is
        // in; there is no "term and course share a year" rule to break any more.
        if (request.sessionDate().isBefore(term.getStartDate())
                || request.sessionDate().isAfter(term.getEndDate())) {
            throw new BusinessValidationException("Session date must be within term");
        }
        attendanceSession.setClassCourse(classCourse);
        attendanceSession.setSessionDate(request.sessionDate());
        return toResponse(sessionRepository.save(attendanceSession));
    }

    @Override
    protected ResourceResponse toResponse(AttendanceSession attendanceSession) {
        return EntityMapper.map(attendanceSession);
    }
}
