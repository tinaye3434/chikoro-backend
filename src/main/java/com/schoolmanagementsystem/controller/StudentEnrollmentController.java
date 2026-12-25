package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.BulkEnrollmentReport;
import com.schoolmanagementsystem.dto.BulkEnrollmentRequest;
import com.schoolmanagementsystem.dto.StudentEnrollmentRequest;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.entity.ClassAssignment;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.service.StudentEnrollmentService;
import com.schoolmanagementsystem.service.BulkEnrollmentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student-enrollments")
public class StudentEnrollmentController
        extends BaseCrudController<StudentEnrollment, StudentEnrollmentRequest, ResourceResponse> {
    private final StudentEnrollmentService enrollmentService;
    private final BulkEnrollmentService bulkEnrollmentService;
    private record Filter(
            Long schoolId,
            Long studentId,
            Long programmeId,
            Long academicYearId,
            EnrollmentStatus status) {}

    public StudentEnrollmentController(StudentEnrollmentService enrollmentService, BulkEnrollmentService bulkEnrollmentService) {
        super(enrollmentService);
        this.enrollmentService = enrollmentService;
        this.bulkEnrollmentService = bulkEnrollmentService;
    }

    @PostMapping("/bulk")
    public BulkEnrollmentReport bulk(@Valid @RequestBody BulkEnrollmentRequest request) {
        return bulkEnrollmentService.run(request);
    }

    @GetMapping("/{id}/history")
    public StudentEnrollmentService.EnrollmentHistory history(@PathVariable Long id) {
        return enrollmentService.history(id);
    }

    @GetMapping("/years")
    public Page<ResourceResponse> years(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) Long studentId, @RequestParam(required = false) Long schoolId,
            @RequestParam(required = false) Long academicYearId) {
        return enrollmentService.list(PageRequest.of(Math.max(0, page), Math.clamp(size, 1, 100), Sort.by("id")),
                Specifications.all(Specifications.equal("student.id", studentId),
                        Specifications.equal("student.school.id", schoolId),
                        Specifications.equal("academicYear.id", academicYearId)));
    }

    @PostMapping("/{id}/transfer")
    public ResourceResponse transfer(@PathVariable Long id, @Valid @RequestBody ClassChange request) {
        return enrollmentService.transfer(id, request.schoolClassId(), request.effectiveDate());
    }

    @PostMapping("/{id}/reconcile")
    public ResourceResponse reconcile(@PathVariable Long id, @Valid @RequestBody ClassChange request) {
        return enrollmentService.reconcile(id, request.schoolClassId(), request.effectiveDate());
    }

    @PostMapping("/{id}/representative")
    public ResourceResponse representative(@PathVariable Long id, @Valid @RequestBody Representative request) {
        return enrollmentService.representative(id, request.assigned());
    }

    @PostMapping("/{id}/interrupt")
    public ResourceResponse interrupt(@PathVariable Long id, @Valid @RequestBody Interruption request) {
        return enrollmentService.interrupt(id, request.status(), request.effectiveDate());
    }

    @PostMapping("/{id}/re-enroll")
    public ResourceResponse reEnroll(@PathVariable Long id, @Valid @RequestBody StudentEnrollmentRequest request) {
        return enrollmentService.reEnroll(id, request);
    }

    public record ClassChange(@NotNull Long schoolClassId, @NotNull LocalDate effectiveDate) {}
    public record Interruption(@NotNull EnrollmentStatus status, @NotNull LocalDate effectiveDate) {}
    public record Representative(@NotNull Boolean assigned) {}

    @Override protected ResourceResponse createResource(StudentEnrollmentRequest request) { return enrollmentService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, StudentEnrollmentRequest request) { return enrollmentService.update(id, request); }
    @Override protected Specification<StudentEnrollment> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(),
                parameters.studentId(),
                parameters.programmeId(),
                parameters.academicYearId(),
                parseEnum(parameters.status(), EnrollmentStatus.class));
        return Specifications.all(
                Specifications.equal("student.school.id", filter.schoolId()),
                Specifications.equal("student.id", filter.studentId()),
                Specifications.equal("programme.id", filter.programmeId()),
                Specifications.equal("academicYear.id", filter.academicYearId()),
                Specifications.equal("programmeEnrollment.status", filter.status()),
                classFilter(parameters.schoolClassId()),
                (root, query, cb) -> {
                    var latest = query.subquery(Long.class);
                    var other = latest.from(StudentEnrollment.class);
                    latest.select(other.get("id")).where(
                            cb.equal(other.get("programmeEnrollment"), root.get("programmeEnrollment")),
                            cb.isTrue(other.get("active")),
                            cb.greaterThan(other.get("academicYear").<LocalDate>get("startDate"),
                                    root.get("academicYear").<LocalDate>get("startDate")));
                    return cb.not(cb.exists(latest));
                });
    }

    private Specification<StudentEnrollment> classFilter(Long classId) {
        if (classId == null) {
            return null;
        }
        return (root, query, cb) -> {
            var match = query.subquery(Long.class);
            var assignment = match.from(ClassAssignment.class);
            LocalDate today = LocalDate.now();
            var entry = root.<LocalDate>get("enrollmentDate");
            var date = cb.<LocalDate>selectCase().when(cb.greaterThan(entry, today), entry).otherwise(today);
            match.select(assignment.get("id")).where(
                    cb.equal(assignment.get("programmeEnrollment"), root.get("programmeEnrollment")),
                    cb.equal(assignment.get("schoolClass").get("id"), classId),
                    cb.isTrue(assignment.get("active")),
                    cb.lessThanOrEqualTo(assignment.<LocalDate>get("startsOn"), date),
                    cb.or(cb.isNull(assignment.get("endsOn")),
                            cb.greaterThan(assignment.<LocalDate>get("endsOn"), date)));
            return cb.exists(match);
        };
    }
    @Override protected Set<String> sortableFields() { return sortableFields("studyYear", "enrollmentDate", "status"); }
}
