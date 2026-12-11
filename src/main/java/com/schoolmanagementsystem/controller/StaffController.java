package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StaffRequest;
import com.schoolmanagementsystem.entity.Staff;
import com.schoolmanagementsystem.enums.StaffType;
import com.schoolmanagementsystem.service.StaffService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The campus staff (D20): lecturers plus the roles that keep the school running.
 *
 * <p>{@code ?schoolId=} narrows to one campus and {@code ?staffType=} to one job - the SPA's offering
 * form asks for {@code staffType=LECTURER}, because only a lecturer may teach a class course.
 */
@RestController
@RequestMapping("/api/staff")
public class StaffController
        extends BaseCrudController<Staff, StaffRequest, ResourceResponse> {
    private final StaffService staffService;
    private record Filter(Long schoolId, String staffType) {}

    public StaffController(StaffService staffService) {
        super(staffService);
        this.staffService = staffService;
    }

    @Override protected ResourceResponse createResource(StaffRequest request) { return staffService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, StaffRequest request) { return staffService.update(id, request); }
    @Override protected Specification<Staff> specification(QueryParameters parameters) {
        Filter filter = new Filter(parameters.schoolId(), parameters.staffType());
        return Specifications.all(
                Specifications.equal("school.id", filter.schoolId()),
                Specifications.equal("type", parseEnum(filter.staffType(), StaffType.class)));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("firstName", "lastName", "email", "type"); }
}
