package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.ProgressionReviewRequest;
import com.schoolmanagementsystem.dto.ProgressionSummary;
import com.schoolmanagementsystem.entity.AcademicYear;
import com.schoolmanagementsystem.entity.ProgressionDecision;
import com.schoolmanagementsystem.entity.ProgrammeEnrollment;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.enums.ProgressionDecisionStatus;
import com.schoolmanagementsystem.enums.ResultStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.security.CurrentUsers;
import com.schoolmanagementsystem.security.SessionCampus;
import java.util.Locale;
import com.schoolmanagementsystem.repository.AcademicYearRepository;
import com.schoolmanagementsystem.repository.AnnualExamResultRepository;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import com.schoolmanagementsystem.repository.ProgressionDecisionRepository;
import com.schoolmanagementsystem.repository.ProgrammeEnrollmentRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Service
public class ProgressionService {
    @PersistenceContext
    private EntityManager entityManager;
    private final ProgressionDecisionRepository decisionRepository;
    private final StudentEnrollmentRepository annualRepository;
    private final ProgrammeEnrollmentRepository programmeRepository;
    private final AcademicYearRepository yearRepository;
    private final AnnualExamResultRepository resultRepository;
    private final ClassAssignmentRepository assignmentRepository;

    public ProgressionService(
            ProgressionDecisionRepository decisionRepository,
            StudentEnrollmentRepository annualRepository,
            ProgrammeEnrollmentRepository programmeRepository,
            AcademicYearRepository yearRepository,
            AnnualExamResultRepository resultRepository,
            ClassAssignmentRepository assignmentRepository) {
        this.decisionRepository = decisionRepository;
        this.annualRepository = annualRepository;
        this.programmeRepository = programmeRepository;
        this.yearRepository = yearRepository;
        this.resultRepository = resultRepository;
        this.assignmentRepository = assignmentRepository;
    }

    @Transactional
    public void evaluate(Long annualId) {
        StudentEnrollment annual = annualRepository.findByIdAndActiveTrue(annualId).orElse(null);
        if (annual == null || annual.getProgrammeEnrollment().isReconciliationRequired()) return;
        ProgrammeEnrollment programme = programmeRepository.lockById(
                annual.getProgrammeEnrollment().getId()).orElse(null);
        Optional<ProgressionDecision> existing =
                decisionRepository.findBySourceEnrollmentIdAndActiveTrue(annualId);
        if (programme == null || (programme.getStatus() != EnrollmentStatus.ENROLLED && existing.isEmpty())) return;
        List<Long> courseIds = assignmentRepository.offeredCourseIds(annualId);
        List<Long> passedIds = resultRepository.findByStudentEnrollmentIdAndActiveTrue(annualId)
                .stream().filter(result -> result.getStatus() == ResultStatus.PASS)
                .map(result -> result.getCourse().getId()).toList();
        if (existing.isPresent()) {
            ProgressionDecision decision = existing.get();
            if ((decision.getStatus() == ProgressionDecisionStatus.PROMOTED
                    || decision.getStatus() == ProgressionDecisionStatus.GRADUATED)
                    && (courseIds.isEmpty() || !passedIds.containsAll(courseIds))) {
                audit(decision, "REVIEW_REQUIRED", "Required annual results no longer support progression");
                decision.setStatus(ProgressionDecisionStatus.REVIEW_REQUIRED);
                decision.setReviewReason("A required annual result was changed or removed after progression");
                decisionRepository.save(decision);
            } else if (decision.getStatus() == ProgressionDecisionStatus.AWAITING_NEXT_YEAR
                    || decision.getStatus() == ProgressionDecisionStatus.RESULTS_PENDING) {
                if (programme.getStatus() == EnrollmentStatus.ENROLLED
                        && !courseIds.isEmpty() && passedIds.containsAll(courseIds)) {
                    apply(annual, programme, decision, courseIds);
                } else {
                    decision.setStatus(ProgressionDecisionStatus.RESULTS_PENDING);
                }
            } else if (decision.getStatus() == ProgressionDecisionStatus.REVERSED
                    && programme.getStatus() == EnrollmentStatus.ENROLLED
                    && !courseIds.isEmpty() && passedIds.containsAll(courseIds)) {
                apply(annual, programme, decision, courseIds);
            }
            return;
        }
        if (courseIds.isEmpty()) return;
        if (!passedIds.containsAll(courseIds)) return;
        if (annualRepository.findByProgrammeEnrollmentIdAndActiveTrueOrderByAcademicYearStartDateAsc(
                programme.getId()).stream().anyMatch(row ->
                row.getAcademicYear().getStartDate().isAfter(annual.getAcademicYear().getStartDate()))) return;
        ProgressionDecision decision = new ProgressionDecision();
        decision.setSourceEnrollment(annual);
        decision.setRequiredCourseIds(courseIds.stream().map(String::valueOf).collect(Collectors.joining(",")));
        decision.setStatus(ProgressionDecisionStatus.AWAITING_NEXT_YEAR);
        decisionRepository.save(decision);
        apply(annual, programme, decision, courseIds);
    }

    void lockAnnual(StudentEnrollment annual) {
        programmeRepository.lockById(annual.getProgrammeEnrollment().getId())
                .orElseThrow(() -> new NotFoundException("Programme enrollment not found"));
    }

    private void apply(StudentEnrollment annual, ProgrammeEnrollment programme,
            ProgressionDecision decision, List<Long> courseIds) {
        decision.setRequiredCourseIds(courseIds.stream().map(String::valueOf).collect(Collectors.joining(",")));
        if (annual.getStudyYear() >= programme.getProgramme().getDurationYears()) {
            programme.setStatus(EnrollmentStatus.COMPLETED);
            programme.setEndedOn(annual.getAcademicYear().getEndDate().plusDays(1));
            decision.setStatus(ProgressionDecisionStatus.GRADUATED);
        } else {
            List<AcademicYear> years = yearRepository.findAllByActiveTrueOrderByStartDateAsc();
            AcademicYear next = years.stream().filter(year -> year.getStartDate() != null
                    && year.getStartDate().isAfter(annual.getAcademicYear().getEndDate()))
                    .findFirst().orElse(null);
            if (next == null) {
                decision.setStatus(ProgressionDecisionStatus.AWAITING_NEXT_YEAR);
                return;
            }
            StudentEnrollment following = decision.getNextEnrollment();
            if (following == null) following = new StudentEnrollment();
            following.setActive(true);
            following.setStudent(annual.getStudent());
            following.setProgrammeEnrollment(programme);
            following.setProgramme(annual.getProgramme());
            following.setAcademicYear(next);
            following.setStudyYear(annual.getStudyYear() + 1);
            following.setEnrollmentDate(next.getStartDate());
            following.setStatus(EnrollmentStatus.ENROLLED);
            decision.setNextEnrollment(annualRepository.save(following));
            decision.setStatus(ProgressionDecisionStatus.PROMOTED);
        }
        decisionRepository.save(decision);
        audit(decision, decision.getStatus().name(), null);
    }

    @Transactional(readOnly = true)
    public ProgressionSummary summary(Long annualId) {
        return decisionRepository.findBySourceEnrollmentIdAndActiveTrue(annualId)
                .map(d -> new ProgressionSummary(d.getStatus(),
                        d.getNextEnrollment() == null ? null : d.getNextEnrollment().getId(),
                        d.getReviewReason(), d.getId()))
                .orElse(new ProgressionSummary(null, null, null, null));
    }

    @Transactional
    public ProgressionSummary review(Long id, ProgressionReviewRequest request) {
        ProgressionDecision decision = decisionRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new NotFoundException("Progression decision not found"));
        ProgrammeEnrollment programme = decision.getSourceEnrollment().getProgrammeEnrollment();
        SessionCampus.requireOwn(programme.getStudent().getSchool().getId(),
                "A school office reviews progression at its own school");
        lockAnnual(decision.getSourceEnrollment());
        entityManager.refresh(decision);
        if (decision.getStatus() != ProgressionDecisionStatus.REVIEW_REQUIRED) {
            throw new ConflictException("Progression decision does not require review");
        }
        String action = request.action().trim().toUpperCase(Locale.ROOT);
        if (!action.equals("UPHOLD") && !action.equals("REVERSE")) {
            throw new BusinessValidationException("Action must be UPHOLD or REVERSE");
        }
        if (action.equals("REVERSE")) reverse(decision);
        decision.setStatus(action.equals("UPHOLD")
                ? ProgressionDecisionStatus.UPHELD : ProgressionDecisionStatus.REVERSED);
        decision.setReviewReason(request.reason().trim());
        decision.setReviewedAt(java.time.LocalDateTime.now());
        decisionRepository.save(decision);
        audit(decision, action, request.reason().trim());
        return summary(decision.getSourceEnrollment().getId());
    }

    private void audit(ProgressionDecision decision, String action, String reason) {
        entityManager.createNativeQuery("""
                insert into progression_audit (decision_id, action, reason, actor, recorded_at)
                values (:id, :action, :reason, :actor, CURRENT_TIMESTAMP)
                """).setParameter("id", decision.getId()).setParameter("action", action)
                .setParameter("reason", reason)
                .setParameter("actor", CurrentUsers.principal().map(user -> user.getUsername()).orElse(null))
                .executeUpdate();
    }

    private void reverse(ProgressionDecision decision) {
        StudentEnrollment next = decision.getNextEnrollment();
        ProgrammeEnrollment programme = decision.getSourceEnrollment().getProgrammeEnrollment();
        if (hasDependentActivity(decision)) {
            throw new ConflictException("Later attendance, marks, invoices, or progression depend on this decision");
        }
        if (next != null) {
            next.setActive(false);
            annualRepository.save(next);
        } else if (programme.getStatus() == EnrollmentStatus.COMPLETED) {
            programme.setStatus(EnrollmentStatus.ENROLLED);
            programme.setEndedOn(null);
        }
    }

    private boolean hasDependentActivity(ProgressionDecision decision) {
        StudentEnrollment next = decision.getNextEnrollment();
        if (next == null) return false;
        Long annualId = next.getId();
        Long studentId = next.getStudent().getId();
        Long yearId = next.getAcademicYear().getId();
        boolean laterYear = annualRepository
                .findByProgrammeEnrollmentIdAndActiveTrueOrderByAcademicYearStartDateAsc(
                        next.getProgrammeEnrollment().getId()).stream()
                .anyMatch(row -> row.getAcademicYear().getStartDate()
                        .isAfter(next.getAcademicYear().getStartDate()));
        return laterYear
                || exists("select count(r) from AnnualExamResult r where r.studentEnrollment.id = :annualId and r.active = true", annualId, null, null)
                || exists("select count(r) from AttendanceRecord r where r.student.id = :studentId and r.attendanceSession.classCourse.term.academicYear.id = :yearId and r.active = true", null, studentId, yearId)
                || exists("select count(r) from CourseworkResult r where r.student.id = :studentId and r.classCourse.term.academicYear.id = :yearId and r.active = true", null, studentId, yearId)
                || exists("select count(i) from Invoice i where i.student.id = :studentId and i.term.academicYear.id = :yearId and i.active = true", null, studentId, yearId)
                || decisionRepository.existsBySourceEnrollmentIdAndActiveTrue(annualId);
    }

    private boolean exists(String jpql, Long annualId, Long studentId, Long yearId) {
        var query = entityManager.createQuery(jpql, Long.class);
        if (annualId != null) query.setParameter("annualId", annualId);
        if (studentId != null) query.setParameter("studentId", studentId);
        if (yearId != null) query.setParameter("yearId", yearId);
        return query.getSingleResult() > 0;
    }

    @Transactional
    public void retryAwaiting() {
        decisionRepository.findAllByActiveTrueAndStatus(ProgressionDecisionStatus.AWAITING_NEXT_YEAR)
                .forEach(decision -> evaluate(decision.getSourceEnrollment().getId()));
    }
}
