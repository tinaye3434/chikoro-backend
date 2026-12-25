package com.schoolmanagementsystem;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.schoolmanagementsystem.dto.AcademicYearRequest;
import com.schoolmanagementsystem.dto.BulkEnrollmentReport;
import com.schoolmanagementsystem.dto.BulkEnrollmentRequest;
import com.schoolmanagementsystem.dto.ProgrammeRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolClassRequest;
import com.schoolmanagementsystem.dto.SchoolRequest;
import com.schoolmanagementsystem.dto.StudentRequest;
import com.schoolmanagementsystem.enums.StatusEnum;
import com.schoolmanagementsystem.service.AcademicYearService;
import com.schoolmanagementsystem.service.BulkEnrollmentService;
import com.schoolmanagementsystem.service.ProgrammeService;
import com.schoolmanagementsystem.service.SchoolClassService;
import com.schoolmanagementsystem.service.SchoolService;
import com.schoolmanagementsystem.service.StudentEnrollmentService;
import com.schoolmanagementsystem.service.StudentService;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class BulkEnrollmentWorkflowTests {
    @Autowired SchoolService schools;
    @Autowired StudentService students;
    @Autowired AcademicYearService years;
    @Autowired ProgrammeService programmes;
    @Autowired SchoolClassService classes;
    @Autowired BulkEnrollmentService bulk;
    @Autowired StudentEnrollmentService enrollments;
    @Autowired StudentEnrollmentRepository enrollmentRepository;
    @Autowired ClassAssignmentRepository assignmentRepository;

    @Test
    void dryRunThenCommitCreatesEnrollmentAndClassAssignmentAndRerunSkips() {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Bulk School", "bulk-school@example.com", null, null, StatusEnum.ACTIVE));
        ResourceResponse student = students.create(new StudentRequest(
                "Jane", "Doe", "bulk-student@example.com", null, null, school.id(), null));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "Bulk Year", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse programme = programmes.create(new ProgrammeRequest("BULK", "Bulk Programme", 3));
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Bulk Class", school.id()));
        List<BulkEnrollmentRequest.StudentRow> rows = List.of(
                new BulkEnrollmentRequest.StudentRow(student.id(), schoolClass.id()));

        var preview = bulk.run(new BulkEnrollmentRequest(true, school.id(), year.id(), programme.id(), 1,
                LocalDate.of(2026, 1, 2), rows));
        assertEquals(BulkEnrollmentReport.Status.VALID, preview.rows().getFirst().status());
        assertEquals(false, enrollmentRepository.findByStudentIdAndAcademicYearIdAndActiveTrue(
                student.id(), year.id()).isPresent());
        var committed = bulk.run(new BulkEnrollmentRequest(false, school.id(), year.id(), programme.id(), 1,
                LocalDate.of(2026, 1, 2), rows));
        assertEquals(BulkEnrollmentReport.Status.CREATED, committed.rows().getFirst().status());
        Long enrollmentId = committed.rows().getFirst().enrollmentId();
        var annualEnrollment = enrollmentRepository.findById(enrollmentId).orElseThrow();
        assertEquals(1, assignmentRepository.findByProgrammeEnrollmentIdAndActiveTrueOrderByStartsOn(
                annualEnrollment.getProgrammeEnrollment().getId()).size());
        var rerun = bulk.run(new BulkEnrollmentRequest(false, school.id(), year.id(), programme.id(), 1,
                LocalDate.of(2026, 1, 2), rows));
        assertEquals(BulkEnrollmentReport.Status.SKIPPED, rerun.rows().getFirst().status());

        ResourceResponse otherClass = classes.create(new SchoolClassRequest("Other Bulk Class", school.id()));
        List<BulkEnrollmentRequest.StudentRow> conflictingRows = List.of(
                new BulkEnrollmentRequest.StudentRow(student.id(), otherClass.id()));

        var conflict = bulk.run(new BulkEnrollmentRequest(false, school.id(), year.id(), programme.id(), 1,
                LocalDate.of(2026, 1, 2), conflictingRows));
        assertEquals(BulkEnrollmentReport.Status.FAILED, conflict.rows().getFirst().status());
    }
}
