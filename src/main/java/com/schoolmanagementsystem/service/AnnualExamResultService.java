package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AnnualExamResultRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AnnualExamResult;
import com.schoolmanagementsystem.entity.Course;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.AnnualExamResultRepository;
import com.schoolmanagementsystem.repository.CourseRepository;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class AnnualExamResultService
        extends BaseCrudService<AnnualExamResult, ResourceResponse> {
    private final AnnualExamResultRepository resultRepository;
    private final CourseRepository courseRepository;
    private final StudentEnrollmentRepository enrollmentRepository;
    private final ClassAssignmentRepository assignmentRepository;
    private final ProgressionService progressionService;

    public AnnualExamResultService(
            AnnualExamResultRepository resultRepository,
            CourseRepository courseRepository,
            StudentEnrollmentRepository enrollmentRepository,
            ClassAssignmentRepository assignmentRepository,
            ProgressionService progressionService) {
        super(resultRepository, "Annual exam result");
        this.resultRepository = resultRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.assignmentRepository = assignmentRepository;
        this.progressionService = progressionService;
    }

    @Transactional
    public ResourceResponse create(AnnualExamResultRequest request) {
        StudentEnrollment year = require(enrollmentRepository, request.studentEnrollmentId(), "Student enrollment");
        progressionService.lockAnnual(year);
        AnnualExamResult result = resultRepository.findByStudentEnrollmentIdAndCourseId(
                year.getId(), request.courseId()).orElseGet(AnnualExamResult::new);
        if (result.getId() != null && result.isActive()) {
            throw new ConflictException("Annual result already exists");
        }
        if (!assignmentRepository.offeredCourseIds(year.getId()).contains(request.courseId())) {
            throw new BusinessValidationException("Course was not offered to this student during the academic year");
        }
        result.setActive(true);
        result.setStudentEnrollment(year);
        result.setCourse(require(courseRepository, request.courseId(), "Course"));
        ResourceResponse response = saveMarks(result, request);
        progressionService.evaluate(request.studentEnrollmentId());
        return response;
    }

    @Transactional
    public ResourceResponse update(Long id, AnnualExamResultRequest request) {
        AnnualExamResult result = requireActive(id);
        progressionService.lockAnnual(result.getStudentEnrollment());
        if (!result.getStudentEnrollment().getId().equals(request.studentEnrollmentId())
                || !result.getCourse().getId().equals(request.courseId())) {
            throw new BusinessValidationException("An annual result's enrollment and course cannot be changed");
        }
        ResourceResponse response = saveMarks(result, request);
        progressionService.evaluate(request.studentEnrollmentId());
        return response;
    }

    @Override
    @Transactional
    public void delete(Long id) {
        AnnualExamResult result = requireActive(id);
        progressionService.lockAnnual(result.getStudentEnrollment());
        Long annualId = result.getStudentEnrollment().getId();
        super.delete(id);
        progressionService.evaluate(annualId);
    }

    private ResourceResponse saveMarks(AnnualExamResult result, AnnualExamResultRequest request) {
        result.setMark(request.mark());
        result.setMaxMark(request.maxMark());
        result.setStatus(ResultSupport.statusFor(request.mark(), request.maxMark()));
        return toResponse(resultRepository.save(result));
    }

    @Override
    protected ResourceResponse toResponse(AnnualExamResult result) {
        return EntityMapper.map(result);
    }
}
