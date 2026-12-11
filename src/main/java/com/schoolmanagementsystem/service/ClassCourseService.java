package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.ClassCourseRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.ClassAcademicYear;
import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.entity.Staff;
import com.schoolmanagementsystem.enums.StaffType;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.ClassAcademicYearRepository;
import com.schoolmanagementsystem.repository.ClassCourseRepository;
import com.schoolmanagementsystem.repository.CourseRepository;
import com.schoolmanagementsystem.repository.StaffRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;
import static com.schoolmanagementsystem.service.DomainSupport.sameSchool;

@Service
public class ClassCourseService extends BaseCrudService<ClassCourse, ResourceResponse> {
    private final ClassCourseRepository classCourseRepository;
    private final ClassAcademicYearRepository classYearRepository;
    private final CourseRepository courseRepository;
    private final StaffRepository staffRepository;

    public ClassCourseService(
            ClassCourseRepository classCourseRepository,
            ClassAcademicYearRepository classYearRepository,
            CourseRepository courseRepository,
            StaffRepository staffRepository) {
        super(classCourseRepository, "Class course");
        this.classCourseRepository = classCourseRepository;
        this.classYearRepository = classYearRepository;
        this.courseRepository = courseRepository;
        this.staffRepository = staffRepository;
    }

    @Transactional
    public ResourceResponse create(ClassCourseRequest request) {
        ensureAssignmentAvailable(request.classAcademicYearId(), request.courseId(), null);
        return save(new ClassCourse(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, ClassCourseRequest request) {
        ClassCourse classCourse = requireActive(id);
        ensureAssignmentAvailable(
                request.classAcademicYearId(), request.courseId(), classCourse);
        return save(classCourse, request);
    }

    private void ensureAssignmentAvailable(
            Long classYearId, Long courseId, ClassCourse current) {
        boolean changed = current == null
                || !current.getClassAcademicYear().getId().equals(classYearId)
                || !current.getCourse().getId().equals(courseId);
        if (changed
                && classCourseRepository.existsByClassAcademicYearIdAndCourseId(
                        classYearId, courseId)) {
            throw new ConflictException("Course already assigned to class year");
        }
    }

    private ResourceResponse save(ClassCourse classCourse, ClassCourseRequest request) {
        ClassAcademicYear classYear = require(
                classYearRepository, request.classAcademicYearId(), "Class academic year");
        Staff lecturer = require(staffRepository, request.lecturerId(), "Staff");
        // D20: the column is a staff row now, but marks belong to whoever teaches the course, so a
        // profile of the school office cannot be assigned to it.
        if (lecturer.getType() != StaffType.LECTURER) {
            throw new BusinessValidationException("Class course lecturer must be a LECTURER");
        }
        sameSchool(
                classYear.getSchoolClass().getSchool().getId(),
                lecturer.getSchool().getId(),
                "Lecturer");
        classCourse.setClassAcademicYear(classYear);
        classCourse.setCourse(require(courseRepository, request.courseId(), "Course"));
        classCourse.setLecturer(lecturer);
        return toResponse(classCourseRepository.save(classCourse));
    }

    @Override
    protected ResourceResponse toResponse(ClassCourse classCourse) {
        return EntityMapper.map(classCourse);
    }
}
