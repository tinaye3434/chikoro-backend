package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.AnnualExamResultRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AnnualExamResult;
import com.schoolmanagementsystem.enums.ResultStatus;
import com.schoolmanagementsystem.service.AnnualExamResultService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/annual-exam-results")
public class AnnualExamResultController
        extends BaseCrudController<AnnualExamResult, AnnualExamResultRequest, ResourceResponse> {
    private final AnnualExamResultService resultService;
    private record Filter(Long schoolId, Long studentId, Long classCourseId, ResultStatus status) {}

    public AnnualExamResultController(AnnualExamResultService resultService) {
        super(resultService);
        this.resultService = resultService;
    }

    @Override protected ResourceResponse createResource(AnnualExamResultRequest request) { return resultService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, AnnualExamResultRequest request) { return resultService.update(id, request); }
    @Override protected Specification<AnnualExamResult> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(),
                parameters.studentId(),
                parameters.classCourseId(),
                parseEnum(parameters.status(), ResultStatus.class));
        return Specifications.all(
                Specifications.equal("student.school.id", filter.schoolId()),
                Specifications.equal("student.id", filter.studentId()),
                Specifications.equal("classCourse.id", filter.classCourseId()),
                Specifications.equal("status", filter.status()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("mark", "maxMark", "status"); }
}
