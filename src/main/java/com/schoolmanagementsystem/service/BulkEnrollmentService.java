package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.BulkEnrollmentReport;
import com.schoolmanagementsystem.dto.BulkEnrollmentReport.RowResult;
import com.schoolmanagementsystem.dto.BulkEnrollmentReport.Status;
import com.schoolmanagementsystem.dto.BulkEnrollmentRequest;
import com.schoolmanagementsystem.dto.StudentEnrollmentRequest;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.security.SessionCampus;
import java.util.ArrayList;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/** Creates each enrollment and its starting class in a separate transaction. */
@Service
public class BulkEnrollmentService {
    public static final int MAX_STUDENTS = 500;
    private final TransactionTemplate rowTransaction;
    private final StudentEnrollmentService enrollmentService;
    private final StudentRepository studentRepository;
    private final StudentEnrollmentRepository enrollmentRepository;
    private final ClassAssignmentRepository assignmentRepository;

    public BulkEnrollmentService(PlatformTransactionManager transactionManager,
            StudentEnrollmentService enrollmentService,
            StudentRepository studentRepository, StudentEnrollmentRepository enrollmentRepository,
            ClassAssignmentRepository assignmentRepository) {
        this.enrollmentService = enrollmentService;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.assignmentRepository = assignmentRepository;
        this.rowTransaction = new TransactionTemplate(transactionManager);
        this.rowTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public BulkEnrollmentReport run(BulkEnrollmentRequest request) {
        if (request == null || request.students() == null || request.students().isEmpty()) {
            throw new BusinessValidationException("An enrollment run needs at least one student");
        }
        if (request.students().size() > MAX_STUDENTS) {
            throw new BusinessValidationException("An enrollment run is limited to " + MAX_STUDENTS + " students per request");
        }
        Long campusId = SessionCampus.resolve(request.schoolId(), "A school office enrolls students at its own school");
        if (campusId == null) throw new BusinessValidationException("An enrollment run needs a school");
        List<RowResult> rows = new ArrayList<>(request.students().size());
        for (BulkEnrollmentRequest.StudentRow row : request.students()) {
            rows.add(enroll(request, row, campusId));
        }
        return new BulkEnrollmentReport(request.dryRun(), rows.size(), count(rows, Status.VALID),
                count(rows, Status.CREATED), count(rows, Status.SKIPPED), count(rows, Status.FAILED), rows);
    }

    private RowResult enroll(BulkEnrollmentRequest request, BulkEnrollmentRequest.StudentRow row, Long campusId) {
        Student candidate = row == null || row.studentId() == null ? null
                : studentRepository.findByIdAndActiveTrue(row.studentId()).orElse(null);
        try {
            RowResult result = rowTransaction.execute(status -> {
                Student student = candidate == null ? null : studentRepository.findByIdForUpdate(candidate.getId()).orElse(null);
                if (student == null || !student.isActive()) {
                    status.setRollbackOnly();
                    return failed(row == null ? null : row.studentId(), candidate, "Student not found or inactive");
                }
                if (!campusId.equals(student.getSchool().getId())) {
                    status.setRollbackOnly();
                    return failed(student.getId(), student, "Student belongs to another school");
                }
                StudentEnrollment existing = enrollmentRepository.findFirstByStudentIdAndAcademicYearIdAndProgrammeEnrollmentStatusAndActiveTrue(
                        student.getId(), request.academicYearId(), EnrollmentStatus.ENROLLED).orElse(null);
                if (existing != null) {
                    var assignment = assignmentRepository.findAt(existing.getProgrammeEnrollment().getId(),
                            existing.getEnrollmentDate());
                    if (existing.getProgramme().getId().equals(request.programmeId())
                            && existing.getStudyYear().equals(request.studyYear())
                            && assignment.filter(a -> a.getSchoolClass().getId().equals(row.schoolClassId())).isPresent()) {
                        return new RowResult(student.getId(), label(student), Status.SKIPPED,
                                existing.getId(), "Enrollment already exists");
                    }
                    return failed(student.getId(), student, "Existing enrollment conflicts with this run");
                }
                Long enrollmentId = enrollmentService.create(new StudentEnrollmentRequest(student.getId(), request.programmeId(),
                        request.academicYearId(), request.studyYear(), request.enrollmentDate(),
                        EnrollmentStatus.ENROLLED, row.schoolClassId())).id();
                if (request.dryRun()) {
                    status.setRollbackOnly();
                    return new RowResult(student.getId(), label(student), Status.VALID, null, null);
                }
                return new RowResult(student.getId(), label(student), Status.CREATED, enrollmentId, null);
            });
            return result == null ? failed(row.studentId(), candidate, "Unexpected server error") : result;
        } catch (NotFoundException | BusinessValidationException | ConflictException ex) {
            return failed(row.studentId(), candidate, ex.getMessage());
        } catch (DataIntegrityViolationException ex) {
            return failed(row.studentId(), candidate, "The operation conflicts with existing data");
        }
    }

    private static RowResult failed(Long id, Student student, String message) {
        return new RowResult(id, student == null ? "Student " + id : label(student), Status.FAILED, null, message);
    }
    private static String label(Student student) { return student.getStudentNumber() + " " + student.getFirstName() + " " + student.getSurname(); }
    private static int count(List<RowResult> rows, Status status) { return (int) rows.stream().filter(row -> row.status() == status).count(); }
}
