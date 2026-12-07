package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AnnualExamResultRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AnnualExamResult;
import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.AnnualExamResultRepository;
import com.schoolmanagementsystem.repository.ClassCourseRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class AnnualExamResultService
        extends BaseCrudService<AnnualExamResult, ResourceResponse> {
    private final AnnualExamResultRepository resultRepository;
    private final StudentRepository studentRepository;
    private final ClassCourseRepository classCourseRepository;
    private final StudentEnrollmentRepository enrollmentRepository;

    public AnnualExamResultService(
            AnnualExamResultRepository resultRepository,
            StudentRepository studentRepository,
            ClassCourseRepository classCourseRepository,
            StudentEnrollmentRepository enrollmentRepository) {
        super(resultRepository, "Annual exam result");
        this.resultRepository = resultRepository;
        this.studentRepository = studentRepository;
        this.classCourseRepository = classCourseRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional
    public ResourceResponse create(AnnualExamResultRequest request) {
        ensureResultAvailable(request.studentId(), request.classCourseId(), null);
        return save(new AnnualExamResult(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, AnnualExamResultRequest request) {
        AnnualExamResult result = requireActive(id);
        ensureResultAvailable(request.studentId(), request.classCourseId(), result);
        return save(result, request);
    }

    private void ensureResultAvailable(
            Long studentId, Long classCourseId, AnnualExamResult current) {
        boolean changed = current == null
                || !current.getStudent().getId().equals(studentId)
                || !current.getClassCourse().getId().equals(classCourseId);
        if (changed
                && resultRepository.existsByStudentIdAndClassCourseId(studentId, classCourseId)) {
            throw new ConflictException("Annual result already exists");
        }
    }

    private ResourceResponse save(AnnualExamResult result, AnnualExamResultRequest request) {
        Student student = require(studentRepository, request.studentId(), "Student");
        ClassCourse classCourse =
                require(classCourseRepository, request.classCourseId(), "Class course");
        verifyEnrollment(student, classCourse);
        result.setStudent(student);
        result.setClassCourse(classCourse);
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
    protected ResourceResponse toResponse(AnnualExamResult result) {
        return EntityMapper.map(result);
    }
}
