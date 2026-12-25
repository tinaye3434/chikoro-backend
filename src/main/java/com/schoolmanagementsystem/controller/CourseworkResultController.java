package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.CourseworkResultRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.CourseworkResult;
import com.schoolmanagementsystem.enums.ResultStatus;
import com.schoolmanagementsystem.service.CourseworkResultService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/coursework-results")
public class CourseworkResultController
        extends BaseCrudController<CourseworkResult, CourseworkResultRequest, ResourceResponse> {
    private final CourseworkResultService resultService;
    private record Filter(
            Long schoolId,
            Long studentId,
            Long termId,
            Long classCourseId,
            ResultStatus status) {}

    public CourseworkResultController(CourseworkResultService resultService) {
        super(resultService);
        this.resultService = resultService;
    }

    @Override protected ResourceResponse createResource(CourseworkResultRequest request) { return resultService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, CourseworkResultRequest request) { return resultService.update(id, request); }
    @Override protected Specification<CourseworkResult> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(),
                parameters.studentId(),
                parameters.termId(),
                parameters.classCourseId(),
                parseEnum(parameters.status(), ResultStatus.class));
        return Specifications.all(
                Specifications.equal("student.school.id", filter.schoolId()),
                Specifications.equal("student.id", filter.studentId()),
                Specifications.equal("classCourse.term.id", filter.termId()),
                Specifications.equal("classCourse.id", filter.classCourseId()),
                Specifications.equal("status", filter.status()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("mark", "maxMark", "status"); }
}
