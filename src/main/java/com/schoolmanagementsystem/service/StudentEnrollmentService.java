package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StudentEnrollmentRequest;
import com.schoolmanagementsystem.entity.*;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.repository.*;
import com.schoolmanagementsystem.security.SessionCampus;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class StudentEnrollmentService extends BaseCrudService<StudentEnrollment, ResourceResponse> {
    private static final String CAMPUS_RULE = "A school office manages enrollment at its own school";

    private final StudentEnrollmentRepository years;
    private final ProgrammeEnrollmentRepository enrollments;
    private final ClassAssignmentRepository assignments;
    private final StudentRepository students;
    private final ProgrammeRepository programmes;
    private final AcademicYearRepository calendar;
    private final SchoolClassRepository classes;
    private final ProgressionService progression;
    private final AttendanceRecordRepository attendance;

    public StudentEnrollmentService(StudentEnrollmentRepository years,
            ProgrammeEnrollmentRepository enrollments, ClassAssignmentRepository assignments,
            StudentRepository students, ProgrammeRepository programmes,
            AcademicYearRepository calendar, SchoolClassRepository classes,
            ProgressionService progression, AttendanceRecordRepository attendance) {
        super(years, "Student enrollment");
        this.years = years;
        this.enrollments = enrollments;
        this.assignments = assignments;
        this.students = students;
        this.programmes = programmes;
        this.calendar = calendar;
        this.classes = classes;
        this.progression = progression;
        this.attendance = attendance;
    }

    @Transactional
    public ResourceResponse create(StudentEnrollmentRequest request) {
        return start(request, null);
    }

    @Transactional
    public ResourceResponse reEnroll(Long id, StudentEnrollmentRequest request) {
        ProgrammeEnrollment previous = requireActive(id).getProgrammeEnrollment();
        if (!previous.getStudent().getId().equals(request.studentId())) {
            throw new BusinessValidationException("Re-enrollment must name the same student");
        }
        Student student = lockStudent(request.studentId());
        previous = lock(previous.getId());
        if (previous.getStatus() != EnrollmentStatus.DEFERRED && previous.getStatus() != EnrollmentStatus.WITHDRAWN) {
            throw new ConflictException("Only a deferred or withdrawn student can be re-enrolled");
        }
        return start(request, previous, student);
    }

    private ResourceResponse start(StudentEnrollmentRequest request, ProgrammeEnrollment previous) {
        return start(request, previous, lockStudent(request.studentId()));
    }

    private ResourceResponse start(StudentEnrollmentRequest request, ProgrammeEnrollment previous, Student student) {
        Long studentId = student.getId();
        if (enrollments.existsByStudentIdAndStatusAndActiveTrue(studentId, EnrollmentStatus.ENROLLED)) {
            throw new ConflictException("Student already has an active enrollment");
        }
        if (previous == null && enrollments.existsByStudentIdAndActiveTrue(studentId)) {
            throw new ConflictException("Student has enrollment history; use re-enrollment after deferral or withdrawal");
        }
        if (previous != null && enrollments.existsByPreviousEnrollmentIdAndActiveTrue(previous.getId())) {
            throw new ConflictException("This enrollment already has a return record");
        }
        if (request.status() != null && request.status() != EnrollmentStatus.ENROLLED) {
            throw new BusinessValidationException("A new enrollment must be active");
        }
        Programme programme = require(programmes, request.programmeId(), "Programme");
        AcademicYear academicYear = require(calendar, request.academicYearId(), "Academic year");
        SchoolClass schoolClass = classroom(student, request.schoolClassId());
        LocalDate date = request.enrollmentDate() == null ? LocalDate.now() : request.enrollmentDate();
        if (academicYear.getStartDate() == null || academicYear.getEndDate() == null
                || date.isBefore(academicYear.getStartDate()) || date.isAfter(academicYear.getEndDate())) {
            throw new BusinessValidationException("Enrollment date must be within academic year");
        }
        if (request.studyYear() > programme.getDurationYears()) {
            throw new BusinessValidationException("Study year exceeds programme duration");
        }
        if (previous != null && (previous.getEndedOn() == null || date.isBefore(previous.getEndedOn()))) {
            throw new BusinessValidationException("Return date must be on or after the previous enrollment ended");
        }

        ProgrammeEnrollment enrollment = new ProgrammeEnrollment();
        enrollment.setStudent(student);
        enrollment.setProgramme(programme);
        enrollment.setPreviousEnrollment(previous);
        enrollment.setStatus(EnrollmentStatus.ENROLLED);
        enrollments.save(enrollment);

        StudentEnrollment year = new StudentEnrollment();
        year.setProgrammeEnrollment(enrollment);
        year.setStudent(student);
        year.setProgramme(programme);
        year.setAcademicYear(academicYear);
        year.setStudyYear(request.studyYear());
        year.setEnrollmentDate(date);
        year.setStatus(EnrollmentStatus.ENROLLED);
        years.save(year);
        addAssignment(enrollment, schoolClass, date);
        return toResponse(year);
    }

    @Transactional
    public ResourceResponse transfer(Long id, Long classId, LocalDate date) {
        StudentEnrollment year = requireActive(id);
        ProgrammeEnrollment enrollment = lock(year.getProgrammeEnrollment().getId());
        requireManageable(enrollment);
        SchoolClass schoolClass = classroom(enrollment.getStudent(), classId);
        ClassAssignment current = openAssignment(enrollment);
        if (current.getSchoolClass().getId().equals(classId)) {
            throw new ConflictException("Student already belongs to this class");
        }
        if (!date.isAfter(current.getStartsOn())) {
            throw new BusinessValidationException("Transfer date must follow the latest class assignment start");
        }
        closeAssignment(current, date);
        addAssignment(enrollment, schoolClass, date);
        evaluateYears(enrollment);
        return toResponse(year);
    }

    @Transactional
    public ResourceResponse interrupt(Long id, EnrollmentStatus status, LocalDate date) {
        if (status != EnrollmentStatus.DEFERRED && status != EnrollmentStatus.WITHDRAWN) {
            throw new BusinessValidationException("Choose deferred or withdrawn");
        }
        StudentEnrollment year = requireActive(id);
        ProgrammeEnrollment enrollment = lock(year.getProgrammeEnrollment().getId());
        if (enrollment.getStatus() != EnrollmentStatus.ENROLLED) {
            throw new ConflictException("Only an active enrollment can be interrupted");
        }
        var current = assignments.findFirstByProgrammeEnrollmentIdAndEndsOnIsNullAndActiveTrue(enrollment.getId());
        if ((current.isPresent() && !date.isAfter(current.get().getStartsOn())) || date.isAfter(LocalDate.now())) {
            throw new BusinessValidationException("Interruption must follow the latest assignment start and cannot be in the future");
        }
        current.ifPresent(a -> closeAssignment(a, date));
        enrollment.setEndedOn(date);
        enrollment.setStatus(status);
        evaluateYears(enrollment);
        return toResponse(year);
    }

    @Transactional
    public ResourceResponse reconcile(Long id, Long classId, LocalDate date) {
        StudentEnrollment year = requireActive(id);
        Student student = lockStudent(year.getStudent().getId());
        ProgrammeEnrollment enrollment = lock(year.getProgrammeEnrollment().getId());
        if (!enrollment.isReconciliationRequired() || enrollment.getStatus() != EnrollmentStatus.ENROLLED) {
            throw new ConflictException("Enrollment does not require reconciliation");
        }
        if (enrollments.existsByStudentIdAndStatusAndActiveTrueAndIdNot(
                student.getId(), EnrollmentStatus.ENROLLED, enrollment.getId())) {
            throw new ConflictException("Resolve competing legacy enrollments before assigning a class");
        }
        SchoolClass assigned = classroom(student, classId);
        ClassAssignment current = assignments.findFirstByProgrammeEnrollmentIdAndEndsOnIsNullAndActiveTrue(enrollment.getId())
                .orElse(null);
        if (date.isBefore(year.getEnrollmentDate()) || (current != null && !date.isAfter(current.getStartsOn()))) {
            throw new BusinessValidationException("Reconciliation date must preserve recorded class history");
        }
        if (current != null) {
            current.setEndsOn(date);
        }
        addAssignment(enrollment, assigned, date);
        enrollment.setReconciliationRequired(false);
        evaluateYears(enrollment);
        return toResponse(year);
    }

    @Transactional
    public ResourceResponse representative(Long id, boolean assigned) {
        StudentEnrollment year = requireActive(id);
        ProgrammeEnrollment enrollment = lock(year.getProgrammeEnrollment().getId());
        requireManageable(enrollment);
        LocalDate today = LocalDate.now();
        ClassAssignment current = assignments.findAt(enrollment.getId(), today)
                .orElseThrow(() -> new ConflictException("Student has no current class"));
        classes.lockForRepresentative(current.getSchoolClass().getId())
                .orElseThrow(() -> new ConflictException("Student class is inactive"));
        if (assigned && assignments.hasOtherRepresentative(current.getSchoolClass().getId(), current.getId(), today)) {
            throw new ConflictException("This class already has a representative");
        }
        current.setClassRepresentative(assigned);
        current.setRepresentativeEndsOn(null);
        return toResponse(year);
    }

    @Transactional(readOnly = true)
    public EnrollmentHistory history(Long id) {
        Long enrollmentId = requireActive(id).getProgrammeEnrollment().getId();
        return new EnrollmentHistory(
                assignments.findByProgrammeEnrollmentIdAndActiveTrueOrderByStartsOn(enrollmentId).stream()
                        .map(a -> new AssignmentHistory(new ClassReference(a.getSchoolClass().getId(),
                                a.getSchoolClass().getName()), a.getStartsOn(), a.getEndsOn())).toList(),
                years.findByProgrammeEnrollmentIdAndActiveTrueOrderByAcademicYearStartDateAsc(enrollmentId)
                        .stream().map(this::annualResponse).toList());
    }

    public record EnrollmentHistory(List<AssignmentHistory> assignments, List<ResourceResponse> years) {}
    public record AssignmentHistory(ClassReference schoolClass, LocalDate startDate, LocalDate endDate) {}
    public record ClassReference(Long id, String label) {}

    @Transactional
    public ResourceResponse update(Long id, StudentEnrollmentRequest request) {
        StudentEnrollment year = requireActive(id);
        lock(year.getProgrammeEnrollment().getId());
        throw new ConflictException("Use the enrollment workflow actions to change enrollment");
    }

    @Override
    @Transactional
    public void delete(Long id) {
        StudentEnrollment year = requireActive(id);
        lock(year.getProgrammeEnrollment().getId());
        throw new ConflictException("Use deferral or withdrawal to close enrollment");
    }

    private ProgrammeEnrollment lock(Long id) {
        ProgrammeEnrollment enrollment = enrollments.lockById(id)
                .orElseThrow(() -> new NotFoundException("Student enrollment not found"));
        SessionCampus.requireOwn(enrollment.getStudent().getSchool().getId(), CAMPUS_RULE);
        return enrollment;
    }

    private Student lockStudent(Long id) {
        Student student = students.findByIdForUpdate(id).filter(Student::isActive)
                .orElseThrow(() -> new NotFoundException("Student not found"));
        SessionCampus.requireOwn(student.getSchool().getId(), CAMPUS_RULE);
        return student;
    }

    private SchoolClass classroom(Student student, Long id) {
        if (id == null) {
            throw new BusinessValidationException("An enrollment needs a class");
        }
        SchoolClass schoolClass = require(classes, id, "School class");
        if (!schoolClass.getSchool().getId().equals(student.getSchool().getId())) {
            throw new BusinessValidationException("Class must belong to the student's school");
        }
        return schoolClass;
    }

    private ClassAssignment openAssignment(ProgrammeEnrollment enrollment) {
        return assignments.findFirstByProgrammeEnrollmentIdAndEndsOnIsNullAndActiveTrue(enrollment.getId())
                .orElseThrow(() -> new ConflictException("Class history needs reconciliation"));
    }

    private void requireManageable(ProgrammeEnrollment enrollment) {
        if (enrollment.getStatus() != EnrollmentStatus.ENROLLED || enrollment.isReconciliationRequired()) {
            throw new ConflictException("Enrollment must be active and reconciled");
        }
    }

    private void closeAssignment(ClassAssignment assignment, LocalDate date) {
        if (attendance.existsByStudentIdAndAttendanceSessionClassCourseSchoolClassIdAndAttendanceSessionSessionDateGreaterThanEqualAndActiveTrue(
                assignment.getProgrammeEnrollment().getStudent().getId(), assignment.getSchoolClass().getId(), date)) {
            throw new ConflictException("The effective date would move the student out of a class with recorded attendance");
        }
        assignment.setEndsOn(date);
    }

    private void addAssignment(ProgrammeEnrollment enrollment, SchoolClass schoolClass, LocalDate date) {
        ClassAssignment assignment = new ClassAssignment();
        assignment.setProgrammeEnrollment(enrollment);
        assignment.setSchoolClass(schoolClass);
        assignment.setStartsOn(date);
        assignments.save(assignment);
    }

    private void evaluateYears(ProgrammeEnrollment enrollment) {
        years.findByProgrammeEnrollmentIdAndActiveTrueOrderByAcademicYearStartDateAsc(enrollment.getId())
                .forEach(year -> progression.evaluate(year.getId()));
    }

    private ResourceResponse annualResponse(StudentEnrollment year) {
        ResourceResponse row = EntityMapper.map(year);
        var fields = new LinkedHashMap<>(row.fields());
        fields.put("progression", progression.summary(year.getId()));
        return new ResourceResponse(row.id(), row.resource(), fields, row.audit());
    }

    @Override
    protected ResourceResponse toResponse(StudentEnrollment year) {
        ResourceResponse row = annualResponse(year);
        ProgrammeEnrollment enrollment = year.getProgrammeEnrollment();
        var fields = new LinkedHashMap<>(row.fields());
        fields.put("status", enrollment.getStatus());
        fields.put("programmeEnrollmentId", enrollment.getId());
        fields.put("previousEnrollmentId", enrollment.getPreviousEnrollment() == null ? null : enrollment.getPreviousEnrollment().getId());
        fields.put("reconciliationRequired", enrollment.isReconciliationRequired());
        LocalDate today = LocalDate.now();
        LocalDate displayDate = today.isBefore(year.getEnrollmentDate()) ? year.getEnrollmentDate() : today;
        assignments.findAt(enrollment.getId(), displayDate).ifPresent(a -> {
            fields.put("schoolClassId", a.getSchoolClass().getId());
            fields.put("schoolClassName", a.getSchoolClass().getName());
            fields.put("classRepresentative", a.isClassRepresentative()
                    && (a.getRepresentativeEndsOn() == null || a.getRepresentativeEndsOn().isAfter(displayDate)));
        });
        return new ResourceResponse(row.id(), row.resource(), fields, row.audit());
    }
}
