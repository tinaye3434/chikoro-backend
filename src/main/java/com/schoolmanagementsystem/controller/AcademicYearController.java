package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.AcademicYearRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AcademicYear;
import com.schoolmanagementsystem.service.AcademicYearService;
import java.util.Set;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The national calendar (decision D13): the year carries no {@code schoolId}, so `?schoolId=` is not
 * a filter here. Terms are filtered through `academicYearId` instead.
 */
@RestController
@RequestMapping("/api/academic-years")
public class AcademicYearController extends BaseCrudController<AcademicYear, AcademicYearRequest, ResourceResponse> {
    private final AcademicYearService academicYearService;

    public AcademicYearController(AcademicYearService academicYearService) {
        super(academicYearService);
        this.academicYearService = academicYearService;
    }

    @Override protected ResourceResponse createResource(AcademicYearRequest request) { return academicYearService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, AcademicYearRequest request) { return academicYearService.update(id, request); }
    @Override protected Set<String> sortableFields() { return sortableFields("name", "startDate", "endDate"); }
}
