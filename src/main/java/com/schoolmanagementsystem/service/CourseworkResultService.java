package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.CourseworkResultRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.entity.CourseworkResult;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.ClassCourseRepository;
import com.schoolmanagementsystem.repository.CourseworkResultRepository;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class CourseworkResultService
        extends BaseCrudService<CourseworkResult, ResourceResponse> {
    private final CourseworkResultRepository resultRepository;
    private final StudentRepository studentRepository;
    private final ClassCourseRepository classCourseRepository;
    private final ClassAssignmentRepository assignmentRepository;

    public CourseworkResultService(
            CourseworkResultRepository resultRepository,
            StudentRepository studentRepository,
            ClassCourseRepository classCourseRepository,
            ClassAssignmentRepository assignmentRepository) {
        super(resultRepository, "Coursework result");
        this.resultRepository = resultRepository;
        this.studentRepository = studentRepository;
        this.classCourseRepository = classCourseRepository;
        this.assignmentRepository = assignmentRepository;
    }

    @Transactional
    public ResourceResponse create(CourseworkResultRequest request) {
        ensureResultAvailable(request.studentId(), request.classCourseId(), null);
        return save(new CourseworkResult(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, CourseworkResultRequest request) {
        CourseworkResult result = requireActive(id);
        ensureResultAvailable(request.studentId(), request.classCourseId(), result);
        return save(result, request);
    }

    private void ensureResultAvailable(
            Long studentId, Long classCourseId, CourseworkResult current) {
        boolean changed = current == null
                || !current.getStudent().getId().equals(studentId)
                || !current.getClassCourse().getId().equals(classCourseId);
        if (changed
                && resultRepository.existsByStudentIdAndClassCourseId(studentId, classCourseId)) {
            throw new ConflictException("Coursework result already exists");
        }
    }

    private ResourceResponse save(CourseworkResult result, CourseworkResultRequest request) {
        Student student = require(studentRepository, request.studentId(), "Student");
        ClassCourse classCourse =
                require(classCourseRepository, request.classCourseId(), "Class course");
        // D24: the offering names a class, the term names the academic year; the result belongs to the
        // enrolment that matches both. There is no "term and course share a year" rule any more.
        verifyEnrollment(student, classCourse);
        result.setStudent(student);
        result.setClassCourse(classCourse);
        result.setMark(request.mark());
        result.setMaxMark(request.maxMark());
        result.setStatus(ResultSupport.statusFor(request.mark(), request.maxMark()));
        return toResponse(resultRepository.save(result));
    }

    private void verifyEnrollment(Student student, ClassCourse classCourse) {
        boolean enrolled = assignmentRepository.studentWasInClassDuring(
                        student.getId(),
                        classCourse.getSchoolClass().getId(),
                        classCourse.getTerm().getStartDate(),
                        classCourse.getTerm().getEndDate(),
                        classCourse.getTerm().getAcademicYear().getId());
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
