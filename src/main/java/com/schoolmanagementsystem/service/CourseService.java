package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.CourseRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.Course;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.CourseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedCode;
import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;

@Service
public class CourseService extends BaseCrudService<Course, ResourceResponse> {
    private final CourseRepository courseRepository;

    public CourseService(CourseRepository courseRepository) {
        super(courseRepository, "Course");
        this.courseRepository = courseRepository;
    }

    @Transactional
    public ResourceResponse create(CourseRequest request) {
        String code = normalizedCode(request.code());
        ensureCodeAvailable(code, null);
        return save(new Course(), request, code);
    }

    @Transactional
    public ResourceResponse update(Long id, CourseRequest request) {
        Course course = requireActive(id);
        String code = normalizedCode(request.code());
        ensureCodeAvailable(code, course);
        return save(course, request, code);
    }

    private void ensureCodeAvailable(String code, Course current) {
        if ((current == null || !current.getCode().equalsIgnoreCase(code))
                && courseRepository.existsByCodeIgnoreCase(code)) {
            throw new ConflictException("Course code already exists");
        }
    }

    private ResourceResponse save(Course course, CourseRequest request, String code) {
        course.setCode(code);
        course.setName(normalizedText(request.name()));
        return toResponse(courseRepository.save(course));
    }

    @Override
    protected ResourceResponse toResponse(Course course) {
        return EntityMapper.map(course);
    }
}
