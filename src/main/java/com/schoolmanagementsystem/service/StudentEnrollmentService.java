package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StudentEnrollmentRequest;
import com.schoolmanagementsystem.entity.ClassAcademicYear;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.ClassAcademicYearRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import java.time.LocalDate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;
import static com.schoolmanagementsystem.service.DomainSupport.sameSchool;

@Service
public class StudentEnrollmentService
        extends BaseCrudService<StudentEnrollment, ResourceResponse> {
    private final StudentEnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final ClassAcademicYearRepository classYearRepository;

    public StudentEnrollmentService(
            StudentEnrollmentRepository enrollmentRepository,
            StudentRepository studentRepository,
            ClassAcademicYearRepository classYearRepository) {
        super(enrollmentRepository, "Student enrollment");
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.classYearRepository = classYearRepository;
    }

    @Transactional
    public ResourceResponse create(StudentEnrollmentRequest request) {
        if (enrollmentRepository.existsByStudentIdAndClassAcademicYearId(
                request.studentId(), request.classAcademicYearId())) {
            throw new ConflictException("Student is already enrolled in this class year");
        }
        return save(new StudentEnrollment(), request, true);
    }

    @Transactional
    public ResourceResponse update(Long id, StudentEnrollmentRequest request) {
        StudentEnrollment enrollment = requireActive(id);
        boolean relationshipChanged =
                !enrollment.getStudent().getId().equals(request.studentId())
                        || !enrollment
                                .getClassAcademicYear()
                                .getId()
                                .equals(request.classAcademicYearId());
        if (relationshipChanged
                && enrollmentRepository.existsByStudentIdAndClassAcademicYearId(
                        request.studentId(), request.classAcademicYearId())) {
            throw new ConflictException("Student is already enrolled in this class year");
        }
        return save(enrollment, request, false);
    }

    private ResourceResponse save(
            StudentEnrollment enrollment,
            StudentEnrollmentRequest request,
            boolean creating) {
        Student student = require(studentRepository, request.studentId(), "Student");
        ClassAcademicYear classYear = require(
                classYearRepository, request.classAcademicYearId(), "Class academic year");
        sameSchool(
                student.getSchool().getId(),
                classYear.getSchoolClass().getSchool().getId(),
                "Class");
        if (request.studyYear() > classYear.getSchoolClass().getProgramme().getDurationYears()) {
            throw new BusinessValidationException("Study year exceeds programme duration");
        }

        EnrollmentStatus status =
                request.status() == null ? EnrollmentStatus.ENROLLED : request.status();
        verifyNoOtherActiveEnrollment(enrollment, student, classYear, status, creating);

        LocalDate enrollmentDate =
                request.enrollmentDate() == null ? LocalDate.now() : request.enrollmentDate();
        verifyEnrollmentDate(enrollmentDate, classYear);

        boolean classRepresentative = Boolean.TRUE.equals(request.classRepresentative());
        verifySingleRepresentative(enrollment, classYear, classRepresentative, creating);

        enrollment.setStudent(student);
        enrollment.setClassAcademicYear(classYear);
        enrollment.setStudyYear(request.studyYear());
        enrollment.setEnrollmentDate(enrollmentDate);
        enrollment.setStatus(status);
        enrollment.setClassRepresentative(classRepresentative);
        return toResponse(enrollmentRepository.save(enrollment));
    }

    private void verifyNoOtherActiveEnrollment(
            StudentEnrollment enrollment,
            Student student,
            ClassAcademicYear classYear,
            EnrollmentStatus status,
            boolean creating) {
        if (status != EnrollmentStatus.ENROLLED) {
            return;
        }
        Long academicYearId = classYear.getAcademicYear().getId();
        boolean anotherEnrollment = creating
                ? enrollmentRepository
                        .existsByStudentIdAndClassAcademicYearAcademicYearIdAndStatusAndActiveTrue(
                                student.getId(), academicYearId, EnrollmentStatus.ENROLLED)
                : enrollmentRepository
                        .existsByStudentIdAndClassAcademicYearAcademicYearIdAndStatusAndActiveTrueAndIdNot(
                                student.getId(),
                                academicYearId,
                                EnrollmentStatus.ENROLLED,
                                enrollment.getId());
        if (anotherEnrollment) {
            throw new ConflictException(
                    "Student already has an active enrollment for this academic year");
        }
    }

    /**
     * One active class representative per class year (D17). The role only grants the ability to fill a
     * register; this flag says whose register, so two representatives for one class year would leave the
     * service unable to answer which of them a record belongs to.
     */
    private void verifySingleRepresentative(
            StudentEnrollment enrollment,
            ClassAcademicYear classYear,
            boolean classRepresentative,
            boolean creating) {
        if (!classRepresentative) {
            return;
        }
        boolean taken = creating
                ? enrollmentRepository
                        .existsByClassAcademicYearIdAndClassRepresentativeTrueAndActiveTrue(
                                classYear.getId())
                : enrollmentRepository
                        .existsByClassAcademicYearIdAndClassRepresentativeTrueAndActiveTrueAndIdNot(
                                classYear.getId(), enrollment.getId());
        if (taken) {
            throw new ConflictException("This class year already has a class representative");
        }
    }

    private void verifyEnrollmentDate(LocalDate enrollmentDate, ClassAcademicYear classYear) {
        if (enrollmentDate.isBefore(classYear.getAcademicYear().getStartDate())
                || enrollmentDate.isAfter(classYear.getAcademicYear().getEndDate())) {
            throw new BusinessValidationException(
                    "Enrollment date must be within academic year");
        }
    }

    @Override
    protected ResourceResponse toResponse(StudentEnrollment enrollment) {
        return EntityMapper.map(enrollment);
    }
}