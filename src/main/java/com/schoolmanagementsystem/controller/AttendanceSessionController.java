package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.AttendanceSessionRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AttendanceSession;
import com.schoolmanagementsystem.service.AttendanceSessionService;
import java.util.Set;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/attendance-sessions")
public class AttendanceSessionController
        extends BaseCrudController<AttendanceSession, AttendanceSessionRequest, ResourceResponse> {
    private final AttendanceSessionService sessionService;
    private record Filter(Long schoolId, Long termId, Long classCourseId) {}

    public AttendanceSessionController(AttendanceSessionService sessionService) {
        super(sessionService);
        this.sessionService = sessionService;
    }

    @GetMapping("/{id}/roster")
    public List<AttendanceSessionService.RosterStudent> roster(@PathVariable Long id) {
        return sessionService.roster(id);
    }

    @Override protected ResourceResponse createResource(AttendanceSessionRequest request) { return sessionService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, AttendanceSessionRequest request) { return sessionService.update(id, request); }
    @Override protected Specification<AttendanceSession> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(), parameters.termId(), parameters.classCourseId());
        return Specifications.all(
                Specifications.equal("classCourse.schoolClass.school.id", filter.schoolId()),
                Specifications.equal("classCourse.term.id", filter.termId()),
                Specifications.equal("classCourse.id", filter.classCourseId()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("sessionDate"); }
}
