package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.ClassCourseRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.entity.SchoolClass;
import com.schoolmanagementsystem.entity.Staff;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.enums.StaffType;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.ClassCourseRepository;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import com.schoolmanagementsystem.repository.CourseRepository;
import com.schoolmanagementsystem.repository.SchoolClassRepository;
import com.schoolmanagementsystem.repository.StaffRepository;
import com.schoolmanagementsystem.repository.TermRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;
import static com.schoolmanagementsystem.service.DomainSupport.sameSchool;

@Service
public class ClassCourseService extends BaseCrudService<ClassCourse, ResourceResponse> {
    private final ClassCourseRepository classCourseRepository;
    private final SchoolClassRepository classRepository;
    private final CourseRepository courseRepository;
    private final StaffRepository staffRepository;
    private final TermRepository termRepository;
    private final ClassAssignmentRepository assignments;
    private final ProgressionService progression;

    public ClassCourseService(
            ClassCourseRepository classCourseRepository,
            SchoolClassRepository classRepository,
            CourseRepository courseRepository,
            StaffRepository staffRepository,
            TermRepository termRepository, ClassAssignmentRepository assignments,
            ProgressionService progression) {
        super(classCourseRepository, "Class course");
        this.classCourseRepository = classCourseRepository;
        this.classRepository = classRepository;
        this.courseRepository = courseRepository;
        this.staffRepository = staffRepository;
        this.termRepository = termRepository;
        this.assignments = assignments;
        this.progression = progression;
    }

    @Transactional
    public ResourceResponse create(ClassCourseRequest request) {
        ensureAssignmentAvailable(request.schoolClassId(), request.termId(), request.courseId(), null);
        return save(new ClassCourse(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, ClassCourseRequest request) {
        ClassCourse classCourse = requireActive(id);
        Long oldClass = classCourse.getSchoolClass().getId();
        Term oldTerm = classCourse.getTerm();
        ensureAssignmentAvailable(
                request.schoolClassId(), request.termId(), request.courseId(), classCourse);
        ResourceResponse result = save(classCourse, request);
        if (!oldClass.equals(request.schoolClassId()) || !oldTerm.getId().equals(request.termId())) {
            evaluate(oldClass, oldTerm);
        }
        return result;
    }

    @Override
    @Transactional
    public void delete(Long id) {
        ClassCourse offering = requireActive(id);
        super.delete(id);
        evaluate(offering.getSchoolClass().getId(), offering.getTerm());
    }

    /** One offering per class and course (D24): the same course is taught once to a class. */
    private void ensureAssignmentAvailable(
            Long schoolClassId, Long termId, Long courseId, ClassCourse current) {
        boolean changed = current == null
                || !current.getSchoolClass().getId().equals(schoolClassId)
                || !current.getTerm().getId().equals(termId)
                || !current.getCourse().getId().equals(courseId);
        if (changed
                && classCourseRepository.existsBySchoolClassIdAndTermIdAndCourseId(
                        schoolClassId, termId, courseId)) {
            throw new ConflictException("Course already assigned to class for this term");
        }
    }

    private ResourceResponse save(ClassCourse classCourse, ClassCourseRequest request) {
        SchoolClass schoolClass =
                require(classRepository, request.schoolClassId(), "School class");
        Staff lecturer = require(staffRepository, request.lecturerId(), "Staff");
        Term term = require(termRepository, request.termId(), "Term");
        // D20: the column is a staff row now, but marks belong to whoever teaches the course, so a
        // profile of the school office cannot be assigned to it.
        if (lecturer.getType() != StaffType.LECTURER) {
            throw new BusinessValidationException("Class course lecturer must be a LECTURER");
        }
        sameSchool(
                schoolClass.getSchool().getId(),
                lecturer.getSchool().getId(),
                "Lecturer");
        classCourse.setSchoolClass(schoolClass);
        classCourse.setTerm(term);
        classCourse.setCourse(require(courseRepository, request.courseId(), "Course"));
        classCourse.setLecturer(lecturer);
        ResourceResponse result = toResponse(classCourseRepository.save(classCourse));
        evaluate(schoolClass.getId(), term);
        return result;
    }

    private void evaluate(Long classId, Term term) {
        assignments.affectedAnnualIds(classId, term.getAcademicYear().getId(),
                term.getStartDate(), term.getEndDate()).forEach(progression::evaluate);
    }

    @Override
    protected ResourceResponse toResponse(ClassCourse classCourse) {
        return EntityMapper.map(classCourse);
    }
}
