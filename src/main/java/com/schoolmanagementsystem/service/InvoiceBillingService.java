package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.BulkInvoiceReport;
import com.schoolmanagementsystem.dto.BulkInvoiceReport.RowResult;
import com.schoolmanagementsystem.dto.BulkInvoiceReport.Status;
import com.schoolmanagementsystem.dto.BulkInvoiceRequest;
import com.schoolmanagementsystem.dto.InvoiceItemRequest;
import com.schoolmanagementsystem.dto.InvoiceRequest;
import com.schoolmanagementsystem.dto.InvoiceResponse;
import com.schoolmanagementsystem.entity.ClassAcademicYear;
import com.schoolmanagementsystem.entity.FeeStructure;
import com.schoolmanagementsystem.entity.FeeType;
import com.schoolmanagementsystem.entity.Invoice;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.enums.CurrencyEnum;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.exception.ForbiddenException;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.repository.ClassAcademicYearRepository;
import com.schoolmanagementsystem.repository.FeeStructureRepository;
import com.schoolmanagementsystem.repository.FeeTypeRepository;
import com.schoolmanagementsystem.repository.InvoiceRepository;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.repository.TermRepository;
import com.schoolmanagementsystem.security.CurrentUser;
import com.schoolmanagementsystem.security.CurrentUsers;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import static com.schoolmanagementsystem.service.DomainSupport.require;
import static com.schoolmanagementsystem.service.DomainSupport.sameSchool;

/**
 * A billing run: one term's invoice for every enrolled student of a selection (decision D19).
 *
 * <p>The roster is resolved here rather than in the browser, because a page is capped at 100 rows and a
 * school is bigger than that: the caller names a few class years of one campus, the server reads the
 * enrollments of the term's academic year, and {@code studentIds} narrows the result. A student the caller
 * named but the selector does not resolve is reported, never dropped in silence.
 *
 * <p>The campus is not a parameter a school office chooses: it comes from the session (D19). A school
 * administrator bills its own school by ticking classes, and naming another campus is refused - the first
 * slice of the row-level scoping the role hierarchy promises (T1c). Only an office without a school of its
 * own, the system administrator, names a campus.
 *
 * <p>Every row goes through {@link InvoiceService#create}, the same write path as typing the invoice in
 * by hand - exactly the argument {@code ImportService} makes (D11): a batch may not be a second, laxer
 * set of rules. The fee amounts come from the national price list (D13) and are copied onto the invoice's
 * items, so a later price change never rewrites an issued bill; a fee type without a price stops the
 * whole run up front instead of failing every row.
 *
 * <p>Each row runs in its own transaction and locks the student first, so two clerks pressing "Bill" on
 * the same batch serialise on that row instead of both finding "no invoice yet". A run is therefore
 * all-or-nothing per student, never per batch: the report says which students still need attention.
 */
@Service
public class InvoiceBillingService {
    private static final Logger log = LoggerFactory.getLogger(InvoiceBillingService.class);

    /** A bigger run is a selection mistake, not a batch a person can check; mirrors {@code MAX_ROWS}. */
    public static final int MAX_STUDENTS = 500;

    private final TransactionTemplate rowTransaction;
    private final InvoiceService invoiceService;
    private final InvoiceRepository invoiceRepository;
    private final StudentRepository studentRepository;
    private final TermRepository termRepository;
    private final StudentEnrollmentRepository enrollmentRepository;
    private final ClassAcademicYearRepository classYearRepository;
    private final FeeStructureRepository feeStructureRepository;
    private final FeeTypeRepository feeTypeRepository;
    private final SchoolRepository schoolRepository;

    public InvoiceBillingService(
            PlatformTransactionManager transactionManager,
            InvoiceService invoiceService,
            InvoiceRepository invoiceRepository,
            StudentRepository studentRepository,
            TermRepository termRepository,
            StudentEnrollmentRepository enrollmentRepository,
            ClassAcademicYearRepository classYearRepository,
            FeeStructureRepository feeStructureRepository,
            FeeTypeRepository feeTypeRepository,
            SchoolRepository schoolRepository) {
        this.invoiceService = invoiceService;
        this.invoiceRepository = invoiceRepository;
        this.studentRepository = studentRepository;
        this.termRepository = termRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.classYearRepository = classYearRepository;
        this.feeStructureRepository = feeStructureRepository;
        this.feeTypeRepository = feeTypeRepository;
        this.schoolRepository = schoolRepository;
        this.rowTransaction = new TransactionTemplate(transactionManager);
        // One transaction per student: a refused row must not take the billed ones down with it.
        this.rowTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    /**
     * Runs the whole batch and reports every student's verdict.
     *
     * @throws BusinessValidationException for a request that cannot be reported student by student: no
     *     fee line, no selector and no student, no campus anywhere, a fee type without a price, or too many
     *     students.
     * @throws ForbiddenException when a school office names a campus other than its own.
     */
    public BulkInvoiceReport run(BulkInvoiceRequest request) {
        if (request == null) {
            throw new BusinessValidationException(
                    "A billing run needs a term, a currency and fee lines");
        }
        Term term = term(request.termId());
        List<InvoiceItemRequest> lines = lines(request.currency(), request.items());
        List<Long> requested = studentIds(request.studentIds());
        if (requested.size() > MAX_STUDENTS) {
            throw tooMany();
        }
        Long campusId = campus(request.selector());
        List<Student> roster = roster(request, term, requested, campusId);
        if (roster.size() > MAX_STUDENTS) {
            throw tooMany();
        }

        boolean dryRun = request.dryRun();
        BulkInvoiceRequest.OnExisting onExisting = request.onExistingOrSkip();
        String outside = outside(request);
        Long academicYearId = term.getAcademicYear().getId();
        List<RowResult> rows = new ArrayList<>(roster.size() + requested.size());
        Map<Long, Student> resolved = new HashMap<>();
        for (Student student : roster) {
            resolved.put(student.getId(), student);
            rows.add(bill(term, request.currency(), lines, student, campusId, dryRun, onExisting));
        }
        for (Long studentId : requested) {
            if (!resolved.containsKey(studentId)) {
                rows.add(notBilled(studentId, academicYearId, outside));
            }
        }
        return new BulkInvoiceReport(
                dryRun,
                term.getId(),
                request.currency(),
                rows.size(),
                count(rows, Status.VALID),
                count(rows, Status.CREATED),
                count(rows, Status.SKIPPED),
                count(rows, Status.FAILED),
                rows);
    }

    private static BusinessValidationException tooMany() {
        return new BusinessValidationException("A billing run is limited to " + MAX_STUDENTS
                + " students per request; narrow the selection");
    }

    private static int count(List<RowResult> rows, Status status) {
        return (int) rows.stream().filter(row -> row.status() == status).count();
    }

    /**
     * One student, one transaction. The student row is locked before the "already billed?" read, and the
     * invoice itself is written by {@link InvoiceService}, so the amounts, the totals and the status all
     * come out exactly as a hand-typed invoice would.
     *
     * <p>A student of another campus is refused here and not only in the roster: {@code studentIds} can name
     * anyone, and a school office may not bill a neighbour's children by id either.
     */
    private RowResult bill(
            Term term,
            CurrencyEnum currency,
            List<InvoiceItemRequest> lines,
            Student candidate,
            Long campusId,
            boolean dryRun,
            BulkInvoiceRequest.OnExisting onExisting) {
        try {
            RowResult result = rowTransaction.execute(transaction -> {
                Student student = studentRepository.findByIdForUpdate(candidate.getId()).orElse(null);
                if (student == null || !student.isActive()) {
                    return failed(candidate, "Student is no longer active");
                }
                if (campusId != null && !campusId.equals(student.getSchool().getId())) {
                    return failed(student, "Student belongs to another school");
                }
                Invoice existing = invoiceRepository
                        .findFirstByStudentIdAndTermIdAndActiveTrueOrderByIdAsc(
                                student.getId(), term.getId())
                        .orElse(null);
                if (existing != null) {
                    return onExisting == BulkInvoiceRequest.OnExisting.FAIL
                            ? failed(student, "Already billed for this term: "
                                    + existing.getInvoiceNumber())
                            : new RowResult(
                                    student.getId(),
                                    label(student),
                                    Status.SKIPPED,
                                    existing.getId(),
                                    existing.getInvoiceNumber(),
                                    "Already billed for this term");
                }
                InvoiceResponse created = invoiceService.create(new InvoiceRequest(
                        student.getId(), term.getId(), currency, lines));
                if (dryRun) {
                    // Same statements, same constraints, same messages - then throw it all away.
                    transaction.setRollbackOnly();
                    return new RowResult(
                            student.getId(), label(student), Status.VALID, null, null, null);
                }
                return new RowResult(
                        student.getId(),
                        label(student),
                        Status.CREATED,
                        created.id(),
                        created.invoiceNumber(),
                        null);
            });
            return result == null ? failed(candidate, "Unexpected server error") : result;
        } catch (NotFoundException | BusinessValidationException | ConflictException ex) {
            return failed(candidate, ex.getMessage());
        } catch (DataIntegrityViolationException ex) {
            return failed(candidate, "The operation conflicts with existing data");
        } catch (RuntimeException ex) {
            log.error(
                    "Billing run for term {} failed at student {}",
                    term.getId(),
                    candidate.getId(),
                    ex);
            return failed(candidate, "Unexpected server error");
        }
    }

    private static RowResult failed(Student student, String message) {
        return new RowResult(student.getId(), label(student), Status.FAILED, null, null, message);
    }

    /** Identifies a student in a report without exposing anything a clerk may not see. */
    private static String label(Student student) {
        return student.getStudentNumber() + " " + student.getFirstName() + " "
                + student.getSurname();
    }

    /**
     * A student the caller named who is not on the resolved roster. It is a {@code FAILED} row and not a
     * silent omission: it was asked for and it will not be billed.
     */
    private RowResult notBilled(Long studentId, Long academicYearId, String outside) {
        Student student = studentRepository.findByIdAndActiveTrue(studentId).orElse(null);
        if (student == null) {
            return new RowResult(
                    studentId, "Student " + studentId, Status.FAILED, null, null,
                    "Student not found: " + studentId);
        }
        boolean enrolled = enrollmentRepository
                .existsByStudentIdAndClassAcademicYearAcademicYearIdAndStatusAndActiveTrue(
                        studentId, academicYearId, EnrollmentStatus.ENROLLED);
        return failed(student, enrolled ? outside : "Not enrolled for this term");
    }

    /** Why an id the selector did not resolve is missing, in the terms the caller selected with. */
    private static String outside(BulkInvoiceRequest request) {
        BulkInvoiceRequest.Selector selector = request.selector();
        if (selector == null) {
            return "Not enrolled for this term";
        }
        return selector.classAcademicYearIds() == null || selector.classAcademicYearIds().isEmpty()
                ? "Not enrolled at this school for this term"
                : "Not enrolled in the selected class years";
    }

    private Term term(Long termId) {
        if (termId == null) {
            throw new BusinessValidationException("A billing run needs a term");
        }
        return termRepository
                .findWithAcademicYearById(termId)
                .filter(Term::isActive)
                .orElseThrow(() -> new NotFoundException("Term not found: " + termId));
    }

    /**
     * The fee lines every invoice carries: the caller's amounts, or the national price list (D13) for the
     * ones left blank. Resolved once, before the first row, so a missing price is one clear 400 instead of
     * five hundred identical row failures.
     */
    private List<InvoiceItemRequest> lines(
            CurrencyEnum currency, List<BulkInvoiceRequest.Item> items) {
        if (currency == null) {
            throw new BusinessValidationException("A billing run needs a currency");
        }
        if (items == null || items.isEmpty()) {
            throw new BusinessValidationException("A billing run needs at least one fee line");
        }
        List<InvoiceItemRequest> lines = new ArrayList<>(items.size());
        for (BulkInvoiceRequest.Item item : items) {
            if (item == null || item.feeTypeId() == null) {
                throw new BusinessValidationException("Every fee line needs a fee type");
            }
            BigDecimal amount =
                    item.amount() == null ? price(currency, item.feeTypeId()) : item.amount();
            if (amount.signum() <= 0) {
                throw new BusinessValidationException(
                        "Every fee line needs an amount greater than zero");
            }
            lines.add(new InvoiceItemRequest(item.feeTypeId(), amount));
        }
        return List.copyOf(lines);
    }

    /** The price list amount the invoice's item is snapshotted from, as {@code InvoiceService} stores it. */
    private BigDecimal price(CurrencyEnum currency, Long feeTypeId) {
        FeeStructure structure = feeStructureRepository
                .findByFeeTypeIdAndCurrencyAndActiveTrue(feeTypeId, currency)
                .orElse(null);
        if (structure != null) {
            return structure.getAmount();
        }
        FeeType feeType = feeTypeRepository
                .findByIdAndActiveTrue(feeTypeId)
                .orElseThrow(() -> new BusinessValidationException(
                        "Fee type not found: " + feeTypeId));
        throw new BusinessValidationException("No " + currency + " price for " + feeType.getCode()
                + "; add it to the price list or give the line an amount");
    }

    /**
     * Who is billed: the selector's roster, narrowed by {@code studentIds} when they are given. Only an
     * {@code ENROLLED} student of the term's academic year can be billed by a run - one-off cases stay
     * available on {@code POST /api/invoices}, which this feature leaves untouched.
     *
     * @param campusId the campus resolved by {@link #campus}, {@code null} only when there is no selector.
     */
    private List<Student> roster(
            BulkInvoiceRequest request, Term term, List<Long> requested, Long campusId) {
        Long academicYearId = term.getAcademicYear().getId();
        BulkInvoiceRequest.Selector selector = request.selector();
        if (selector == null) {
            if (requested.isEmpty()) {
                throw new BusinessValidationException(
                        "A billing run needs a school or at least one student");
            }
            List<Student> enrolled = new ArrayList<>(requested.size());
            for (Long studentId : requested) {
                Student student = enrolledStudent(studentId, academicYearId);
                if (student != null) {
                    enrolled.add(student);
                }
            }
            return ordered(enrolled);
        }
        require(schoolRepository, campusId, "School");
        List<Long> classYearIds = classYearIds(selector, campusId, academicYearId);
        List<StudentEnrollment> enrollments = classYearIds.isEmpty()
                ? enrollmentRepository
                        .findByStatusAndActiveTrueAndStudentSchoolIdAndClassAcademicYearAcademicYearIdOrderByStudentStudentNumberAsc(
                                EnrollmentStatus.ENROLLED, campusId, academicYearId)
                : enrollmentRepository
                        .findByClassAcademicYearIdInAndStatusAndActiveTrueOrderByStudentStudentNumberAsc(
                                classYearIds, EnrollmentStatus.ENROLLED);
        Map<Long, Student> students = new LinkedHashMap<>();
        for (StudentEnrollment enrollment : enrollments) {
            Student student = enrollment.getStudent();
            if (student.isActive()) {
                students.putIfAbsent(student.getId(), student);
            }
        }
        Set<Long> narrow = Set.copyOf(requested);
        List<Student> resolved = new ArrayList<>(students.size());
        for (Student student : students.values()) {
            if (narrow.isEmpty() || narrow.contains(student.getId())) {
                resolved.add(student);
            }
        }
        return ordered(resolved);
    }

    private Student enrolledStudent(Long studentId, Long academicYearId) {
        return studentRepository
                .findByIdAndActiveTrue(studentId)
                .filter(student -> enrollmentRepository
                        .existsByStudentIdAndClassAcademicYearAcademicYearIdAndStatusAndActiveTrue(
                                studentId, academicYearId, EnrollmentStatus.ENROLLED))
                .orElse(null);
    }

    /** Student number order, so two runs over the same roster produce the same report. */
    private static List<Student> ordered(List<Student> students) {
        return students.stream()
                .sorted(Comparator.comparing(Student::getStudentNumber))
                .toList();
    }

    /**
     * The campus a run bills (D19). The session's school wins whenever there is one: a school office bills
     * its own campus without naming it, and a selector that names another campus is a {@code 403} rather than
     * a silently ignored field. An office with no school of its own - the system administrator - has to give
     * one, and a request with no selector at all needs none ({@code null}).
     *
     * <p>Read from {@link CurrentUsers} and not from the payload, because a request body cannot say who is
     * asking. Tests and internal calls without a session fall back to the selector.
     */
    private Long campus(BulkInvoiceRequest.Selector selector) {
        Long own = CurrentUsers.principal().map(CurrentUser::schoolId).orElse(null);
        Long requested = selector == null ? null : selector.schoolId();
        if (own == null) {
            if (selector != null && requested == null) {
                throw new BusinessValidationException("A billing run needs a school");
            }
            return requested;
        }
        if (requested != null && !requested.equals(own)) {
            throw new ForbiddenException("A school office bills its own school");
        }
        return own;
    }

    /**
     * The class years a run was narrowed to. Each one must sit in the term's academic year and in the run's
     * campus: a class year from elsewhere would silently bill the wrong children.
     */
    private List<Long> classYearIds(
            BulkInvoiceRequest.Selector selector, Long campusId, Long academicYearId) {
        if (selector.classAcademicYearIds() == null) {
            return List.of();
        }
        List<Long> classYearIds = selector.classAcademicYearIds().stream()
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        for (Long classYearId : classYearIds) {
            ClassAcademicYear classYear = classYearRepository
                    .findWithScopeById(classYearId)
                    .filter(ClassAcademicYear::isActive)
                    .orElseThrow(() ->
                            new NotFoundException("Class academic year not found: " + classYearId));
            if (!classYear.getAcademicYear().getId().equals(academicYearId)) {
                throw new BusinessValidationException(
                        "Class year " + classYearId + " is not part of the term's academic year");
            }
            sameSchool(
                    campusId,
                    classYear.getSchoolClass().getSchool().getId(),
                    "Class year " + classYearId);
        }
        return classYearIds;
    }

    private static List<Long> studentIds(List<Long> requested) {
        if (requested == null) {
            return List.of();
        }
        return requested.stream().filter(Objects::nonNull).distinct().toList();
    }
}
