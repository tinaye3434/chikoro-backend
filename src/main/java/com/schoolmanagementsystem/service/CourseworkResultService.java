package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.CourseworkResultRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.entity.CourseworkResult;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.ClassCourseRepository;
import com.schoolmanagementsystem.repository.CourseworkResultRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.repository.TermRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class CourseworkResultService
        extends BaseCrudService<CourseworkResult, ResourceResponse> {
    private final CourseworkResultRepository resultRepository;
    private final StudentRepository studentRepository;
    private final ClassCourseRepository classCourseRepository;
    private final TermRepository termRepository;
    private final StudentEnrollmentRepository enrollmentRepository;

    public CourseworkResultService(
            CourseworkResultRepository resultRepository,
            StudentRepository studentRepository,
            ClassCourseRepository classCourseRepository,
            TermRepository termRepository,
            StudentEnrollmentRepository enrollmentRepository) {
        super(resultRepository, "Coursework result");
        this.resultRepository = resultRepository;
        this.studentRepository = studentRepository;
        this.classCourseRepository = classCourseRepository;
        this.termRepository = termRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional
    public ResourceResponse create(CourseworkResultRequest request) {
        ensureResultAvailable(
                request.studentId(), request.classCourseId(), request.termId(), null);
        return save(new CourseworkResult(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, CourseworkResultRequest request) {
        CourseworkResult result = requireActive(id);
        ensureResultAvailable(
                request.studentId(), request.classCourseId(), request.termId(), result);
        return save(result, request);
    }

    private void ensureResultAvailable(
            Long studentId, Long classCourseId, Long termId, CourseworkResult current) {
        boolean changed = current == null
                || !current.getStudent().getId().equals(studentId)
                || !current.getClassCourse().getId().equals(classCourseId)
                || !current.getTerm().getId().equals(termId);
        if (changed
                && resultRepository.existsByStudentIdAndClassCourseIdAndTermId(
                        studentId, classCourseId, termId)) {
            throw new ConflictException("Coursework result already exists");
        }
    }

    private ResourceResponse save(CourseworkResult result, CourseworkResultRequest request) {
        Student student = require(studentRepository, request.studentId(), "Student");
        ClassCourse classCourse =
                require(classCourseRepository, request.classCourseId(), "Class course");
        Term term = require(termRepository, request.termId(), "Term");
        Long academicYearId = classCourse.getClassAcademicYear().getAcademicYear().getId();
        if (!academicYearId.equals(term.getAcademicYear().getId())) {
            throw new BusinessValidationException(
                    "Term and course must share an academic year");
        }
        verifyEnrollment(student, classCourse);
        result.setStudent(student);
        result.setClassCourse(classCourse);
        result.setTerm(term);
        result.setMark(request.mark());
        result.setMaxMark(request.maxMark());
        result.setStatus(ResultSupport.statusFor(request.mark(), request.maxMark()));
        return toResponse(resultRepository.save(result));
    }

    private void verifyEnrollment(Student student, ClassCourse classCourse) {
        boolean enrolled = enrollmentRepository
                .existsByStudentIdAndClassAcademicYearIdAndStatusAndActiveTrue(
                        student.getId(),
                        classCourse.getClassAcademicYear().getId(),
                        EnrollmentStatus.ENROLLED);
        if (!enrolled) {
            throw new BusinessValidationException(
                    "Student is not actively enrolled in this course's class");
        }
    }

    @Override
    protected ResourceResponse toResponse(CourseworkResult result) {
        return EntityMapper.map(result);
    }
}
