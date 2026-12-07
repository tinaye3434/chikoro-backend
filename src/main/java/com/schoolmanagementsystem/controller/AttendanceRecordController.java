package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.AttendanceRecordRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AttendanceRecord;
import com.schoolmanagementsystem.service.AttendanceRecordService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/attendance-records")
public class AttendanceRecordController
        extends BaseCrudController<AttendanceRecord, AttendanceRecordRequest, ResourceResponse> {
    private final AttendanceRecordService recordService;
    private record Filter(Long schoolId, Long studentId, Long sessionId, Boolean present) {}

    public AttendanceRecordController(AttendanceRecordService recordService) {
        super(recordService);
        this.recordService = recordService;
    }

    @Override protected ResourceResponse createResource(AttendanceRecordRequest request) { return recordService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, AttendanceRecordRequest request) { return recordService.update(id, request); }
    @Override protected Specification<AttendanceRecord> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(),
                parameters.studentId(),
                parameters.attendanceSessionId(),
                parseBoolean(parameters.status()));
        return Specifications.all(
                Specifications.equal("student.school.id", filter.schoolId()),
                Specifications.equal("student.id", filter.studentId()),
                Specifications.equal("attendanceSession.id", filter.sessionId()),
                Specifications.equal("status", filter.present()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("status"); }
}
