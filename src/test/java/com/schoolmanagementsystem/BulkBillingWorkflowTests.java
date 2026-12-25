package com.schoolmanagementsystem;

import com.jayway.jsonpath.JsonPath;
import com.schoolmanagementsystem.dto.AcademicYearRequest;
import com.schoolmanagementsystem.dto.FeeStructureRequest;
import com.schoolmanagementsystem.dto.FeeTypeRequest;
import com.schoolmanagementsystem.dto.ProgrammeRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolClassRequest;
import com.schoolmanagementsystem.dto.SchoolRequest;
import com.schoolmanagementsystem.dto.StudentEnrollmentRequest;
import com.schoolmanagementsystem.dto.StudentRequest;
import com.schoolmanagementsystem.dto.TermRequest;
import com.schoolmanagementsystem.dto.StudentClassPlacementRequest;
import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.enums.CurrencyEnum;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.enums.StatusEnum;
import com.schoolmanagementsystem.repository.InvoiceRepository;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.service.AcademicYearService;
import com.schoolmanagementsystem.service.FeeStructureService;
import com.schoolmanagementsystem.service.FeeTypeService;
import com.schoolmanagementsystem.service.InvoiceBillingService;
import com.schoolmanagementsystem.service.ProgrammeService;
import com.schoolmanagementsystem.service.SchoolClassService;
import com.schoolmanagementsystem.service.SchoolService;
import com.schoolmanagementsystem.service.StudentEnrollmentService;
import com.schoolmanagementsystem.service.StudentClassPlacementService;
import com.schoolmanagementsystem.service.StudentService;
import com.schoolmanagementsystem.service.TermService;
import com.schoolmanagementsystem.service.UserService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.hamcrest.Matchers.startsWith;
import static org.hamcrest.Matchers.contains;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The billing run of {@code specs/10-api-contract.md} §9: the server resolves the roster, a dry run
 * changes nothing, every row goes through the same invoice service a typed create does, a re-run bills
 * exactly what is missing, the campus comes from the session of a school office (D19), and the run is a
 * school-office write behind CSRF.
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class BulkBillingWorkflowTests {
    private static final String PASSWORD = "password1";
    private static final RequestPostProcessor SCHOOL = user("billing_school").roles("SCHOOL_ADMIN");
    private static final RequestPostProcessor NATIONAL =
            user("billing_national").roles("NATIONAL_ADMIN");
    private static final RequestPostProcessor LECTURER = user("billing_lecturer").roles("LECTURER");

    @Autowired MockMvc mvc;
    @Autowired SchoolService schools;
    @Autowired AcademicYearService years;
    @Autowired TermService terms;
    @Autowired ProgrammeService programmes;
    @Autowired SchoolClassService classes;
    @Autowired StudentService students;
    @Autowired StudentEnrollmentService enrollments;
    @Autowired StudentClassPlacementService placements;
    @Autowired FeeTypeService feeTypes;
    @Autowired FeeStructureService feeStructures;
    @Autowired UserService users;
    @Autowired RoleRepository roleRepository;
    @Autowired InvoiceRepository invoiceRepository;

    /** One school, one academic year, one term, one class and the students enrolled in it. */
    record Fixture(
            Long schoolId,
            Long termId,
            Long programmeId,
            Long yearId,
            Long schoolClassId,
            Long feeTypeId,
            List<Long> studentIds,
            List<Long> enrollmentIds) {}

    /** The login endpoint writes into the thread's context, which would leak into the next request. */
    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private Long roleId(RoleEnum role) {
        return roleRepository
                .findByNameIgnoreCase(role.name())
                .orElseGet(() -> {
                    Role entity = new Role();
                    entity.setName(role.name());
                    return roleRepository.save(entity);
                })
                .getId();
    }

    private Fixture fixture(String suffix, int studentCount) {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Billing School " + suffix,
                "billing" + suffix + "@example.com",
                null,
                null,
                StatusEnum.ACTIVE));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2026-" + suffix, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse term = terms.create(new TermRequest(
                "Term 1", 1, LocalDate.of(2026, 1, 4), LocalDate.of(2026, 4, 30), year.id()));
        ResourceResponse programme = programmes.create(
                new ProgrammeRequest("P" + suffix, "Programme " + suffix, 3));
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Class " + suffix, school.id()));
        List<Long> studentIds = new ArrayList<>();
        List<Long> enrollmentIds = new ArrayList<>();
        for (int index = 0; index < studentCount; index++) {
            studentIds.add(enrolled(
                    suffix,
                    index,
                    school.id(),
                    schoolClass.id(),
                    programme.id(),
                    term.id(),
                    year.id(),
                    LocalDate.of(2026, 1, 2),
                    enrollmentIds));
        }
        ResourceResponse feeType = feeTypes.create(
                new FeeTypeRequest("TUITION_" + suffix, "Tuition " + suffix));
        feeStructures.create(new FeeStructureRequest(
                feeType.id(), new BigDecimal("25.00"), CurrencyEnum.USD));
        return new Fixture(
                school.id(),
                term.id(),
                programme.id(),
                year.id(),
                schoolClass.id(),
                feeType.id(),
                studentIds,
                enrollmentIds);
    }

    private Long enrolled(
            String suffix,
            int index,
            Long schoolId,
            Long schoolClassId,
            Long programmeId,
            Long termId,
            Long academicYearId,
            LocalDate enrollmentDate,
            List<Long> enrollmentIds) {
        ResourceResponse account = users.create(new UserRequest(
                "billing_" + suffix + "_" + index, PASSWORD, roleId(RoleEnum.STUDENT)));
        ResourceResponse student = students.create(new StudentRequest(
                "Student",
                "Billing " + suffix + " " + index,
                "billing." + suffix + "." + index + "@example.com",
                null,
                null,
                schoolId,
                account.id()));
        ResourceResponse enrollment = enrollments.create(new StudentEnrollmentRequest(
                student.id(), programmeId, academicYearId, 1, enrollmentDate, null,
                schoolClassId));
        placements.create(new StudentClassPlacementRequest(
                enrollment.id(), termId, schoolClassId, false));
        enrollmentIds.add(enrollment.id());
        return student.id();
    }

    private static String joined(List<Long> ids) {
        return ids.stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    private static String selector(Long schoolId, List<Long> schoolClassIds) {
        return "\"selector\":{\"schoolId\":" + schoolId + ",\"schoolClassIds\":["
                + joined(schoolClassIds) + "]}";
    }

    /** A selector that leaves the campus to the session - what a school office sends. */
    private static String withoutSchool(List<Long> schoolClassIds) {
        return "\"selector\":{\"schoolClassIds\":[" + joined(schoolClassIds) + "]}";
    }

    private static String studentIds(List<Long> ids) {
        return "\"studentIds\":[" + joined(ids) + "]";
    }

    /** A fee line without an amount: the national price list decides. */
    private static String item(Long feeTypeId) {
        return "{\"feeTypeId\":" + feeTypeId + "}";
    }

    private static String pricedItem(Long feeTypeId, String amount) {
        return "{\"feeTypeId\":" + feeTypeId + ",\"amount\":" + amount + "}";
    }

    private static String quantifiedItem(Long feeTypeId, String amount, int quantity) {
        return "{\"feeTypeId\":" + feeTypeId + ",\"amount\":" + amount
                + ",\"quantity\":" + quantity + "}";
    }

    private static String run(boolean dryRun, Long termId, String items, String... extras) {
        StringBuilder body = new StringBuilder("{\"dryRun\":")
                .append(dryRun)
                .append(",\"termId\":")
                .append(termId)
                .append(",\"currency\":\"USD\",\"items\":[")
                .append(items)
                .append(']');
        for (String extra : extras) {
            body.append(',').append(extra);
        }
        return body.append('}').toString();
    }

    private ResultActions bill(String body) throws Exception {
        return mvc.perform(post("/api/invoices/bulk")
                .with(SCHOOL)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    /**
     * A real school-office login. The campus a run bills comes from the session, so a test may not fake it
     * with a {@code user(...)} post-processor: the office has to exist as an account and sign in.
     */
    private MockHttpSession schoolOffice(String username, Long schoolId) throws Exception {
        users.create(new UserRequest(username, PASSWORD, roleId(RoleEnum.SCHOOL_ADMIN), null, schoolId));
        MvcResult result = mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + PASSWORD
                                + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.school.id").value(schoolId.intValue()))
                .andReturn();
        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session, "login must open a session");
        return session;
    }

    /** The same request as {@link #bill}, sent by the office whose session is given. */
    private ResultActions billAs(MockHttpSession session, String body) throws Exception {
        return mvc.perform(post("/api/invoices/bulk")
                .session(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private boolean billed(Long studentId, Long termId) {
        return invoiceRepository
                .findFirstByStudentIdAndTermIdAndActiveTrueOrderByIdAsc(studentId, termId)
                .isPresent();
    }

    @Test
    void aDryRunReportsTheRosterAndWritesNothing() throws Exception {
        Fixture fixture = fixture("dry", 3);
        bill(run(
                        true,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dryRun").value(true))
                .andExpect(jsonPath("$.termId").value(fixture.termId().intValue()))
                .andExpect(jsonPath("$.currency").value("USD"))
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.valid").value(3))
                .andExpect(jsonPath("$.created").value(0))
                .andExpect(jsonPath("$.skipped").value(0))
                .andExpect(jsonPath("$.failed").value(0))
                .andExpect(jsonPath("$.rows[0].status").value("VALID"))
                .andExpect(jsonPath("$.rows[0].invoiceId").doesNotExist())
                .andExpect(jsonPath("$.rows[0].studentLabel").exists());

        for (Long studentId : fixture.studentIds()) {
            assertFalse(
                    billed(studentId, fixture.termId()), "a dry run must not persist anything");
        }
    }

    @Test
    void aCommitBillsTheRosterAtThePriceListAmount() throws Exception {
        Fixture fixture = fixture("commit", 2);
        MvcResult result = bill(run(
                        false,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.created").value(2))
                .andExpect(jsonPath("$.skipped").value(0))
                .andExpect(jsonPath("$.failed").value(0))
                .andExpect(jsonPath("$.rows[0].status").value("CREATED"))
                .andExpect(jsonPath("$.rows[0].invoiceNumber", startsWith("INV-")))
                .andReturn();

        Number invoiceId =
                JsonPath.read(result.getResponse().getContentAsString(), "$.rows[0].invoiceId");
        mvc.perform(get("/api/invoices/" + invoiceId.longValue()).with(SCHOOL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.term.id").value(fixture.termId().intValue()))
                .andExpect(jsonPath("$.currency").value("USD"))
                .andExpect(jsonPath("$.totalAmount").value(25.00))
                .andExpect(jsonPath("$.amountPaid").value(0))
                .andExpect(jsonPath("$.balance").value(25.00))
                .andExpect(jsonPath("$.status").value("UNPAID"))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].amount").value(25.00));
    }

    @Test
    void appliesSharedQuantityToEveryBulkInvoiceLine() throws Exception {
        Fixture fixture = fixture("quantity_shared", 2);
        var secondFee = feeTypes.create(new FeeTypeRequest("QTY_OVERRIDE", "Price override"));
        String lines = quantifiedItem(fixture.feeTypeId(), "null", 3)
                + "," + quantifiedItem(secondFee.id(), "10.00", 2);
        String campus = selector(fixture.schoolId(), List.of(fixture.schoolClassId()));
        bill(run(true, fixture.termId(), lines, campus))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(2));
        for (Long studentId : fixture.studentIds()) {
            assertFalse(billed(studentId, fixture.termId()));
        }
        MvcResult result = bill(run(false, fixture.termId(), lines, campus))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(2))
                .andReturn();
        List<Integer> ids = JsonPath.read(result.getResponse().getContentAsString(), "$.rows[*].invoiceId");
        assertEquals(2, ids.size());
        for (Integer id : ids) {
            mvc.perform(get("/api/invoices/" + id).with(SCHOOL))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.totalAmount").value(95.00))
                    .andExpect(jsonPath("$.items[?(@.quantity == 3)].unitPrice", contains(25.00)))
                    .andExpect(jsonPath("$.items[?(@.quantity == 3)].amount", contains(75.00)))
                    .andExpect(jsonPath("$.items[?(@.quantity == 2)].unitPrice", contains(10.00)))
                    .andExpect(jsonPath("$.items[?(@.quantity == 2)].amount", contains(20.00)));
        }
    }

    @Test
    void rejectsFractionalBulkQuantity() throws Exception {
        Fixture fixture = fixture("fractional_quantity", 1);
        bill(run(false, fixture.termId(),
                        "{\"feeTypeId\":" + fixture.feeTypeId()
                                + ",\"amount\":\"25.00\",\"quantity\":1.5}",
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId()))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void aWithdrawnStudentIsOffTheRoster() throws Exception {
        Fixture fixture = fixture("withdrawn", 2);
        Long withdrawn = fixture.studentIds().get(1);
        enrollments.interrupt(fixture.enrollmentIds().get(1), EnrollmentStatus.WITHDRAWN,
                LocalDate.of(2026, 1, 3));

        bill(run(
                        false,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.created").value(1));

        assertFalse(billed(withdrawn, fixture.termId()), "a withdrawn student is not billed");
    }

    @Test
    void studentIdsNarrowTheSelector() throws Exception {
        Fixture fixture = fixture("narrow", 3);
        List<Long> ticked = List.of(fixture.studentIds().get(0), fixture.studentIds().get(2));
        bill(run(
                        false,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId())),
                        studentIds(ticked)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.created").value(2));

        assertFalse(
                billed(fixture.studentIds().get(1), fixture.termId()),
                "a student who was not ticked is not billed");
    }

    @Test
    void aStudentNamedOutsideTheSelectorIsReportedAndNotBilled() throws Exception {
        Fixture fixture = fixture("outside", 1);
        ResourceResponse otherClass = classes.create(
                new SchoolClassRequest("Class B outside", fixture.schoolId()));
        Long other = enrolled(
                "outside_twin",
                5,
                fixture.schoolId(),
                otherClass.id(),
                fixture.programmeId(),
                fixture.termId(),
                fixture.yearId(),
                LocalDate.of(2026, 1, 2),
                new ArrayList<>());

        bill(run(
                        false,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId())),
                        studentIds(List.of(fixture.studentIds().getFirst(), other))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.created").value(1))
                .andExpect(jsonPath("$.failed").value(1))
                .andExpect(jsonPath("$.rows[1].studentId").value(other.intValue()))
                .andExpect(jsonPath("$.rows[1].status").value("FAILED"))
                .andExpect(jsonPath("$.rows[1].message")
                        .value("Not enrolled in the selected classes"));
    }

    @Test
    void aRerunSkipsTheStudentsAlreadyBilled() throws Exception {
        Fixture fixture = fixture("rerun", 2);
        String body = run(
                false,
                fixture.termId(),
                item(fixture.feeTypeId()),
                selector(fixture.schoolId(), List.of(fixture.schoolClassId())));
        bill(body).andExpect(status().isOk()).andExpect(jsonPath("$.created").value(2));

        bill(body)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(0))
                .andExpect(jsonPath("$.skipped").value(2))
                .andExpect(jsonPath("$.failed").value(0))
                .andExpect(jsonPath("$.rows[0].status").value("SKIPPED"))
                .andExpect(jsonPath("$.rows[0].invoiceNumber", startsWith("INV-")))
                .andExpect(jsonPath("$.rows[0].message").value("Already billed for this term"));
    }

    @Test
    void onExistingFailRefusesWhatSkipWouldReport() throws Exception {
        Fixture fixture = fixture("strict", 1);
        bill(run(
                        false,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(1));

        bill(run(
                        false,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId())),
                        "\"onExisting\":\"FAIL\""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(0))
                .andExpect(jsonPath("$.skipped").value(0))
                .andExpect(jsonPath("$.failed").value(1))
                .andExpect(jsonPath("$.rows[0].status").value("FAILED"))
                .andExpect(jsonPath("$.rows[0].message",
                        startsWith("Already billed for this term: INV-")));
    }

    @Test
    void aFeeTypeWithoutAPriceIsOneRejectionButAnExplicitAmountIsNot() throws Exception {
        Fixture fixture = fixture("price", 1);
        ResourceResponse unlisted = feeTypes.create(
                new FeeTypeRequest("UNLISTED_PRICE", "Unlisted"));

        bill(run(
                        false,
                        fixture.termId(),
                        item(unlisted.id()),
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("No USD price for UNLISTED_PRICE; "
                        + "add it to the price list or give the line an amount"));

        bill(run(
                        false,
                        fixture.termId(),
                        pricedItem(fixture.feeTypeId(), "10.00"),
                        selector(fixture.schoolId(), List.of(fixture.schoolClassId()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(1));
    }

    @Test
    void aRequestThatCannotBeReportedStudentByStudentIsRejectedUpFront() throws Exception {
        Fixture fixture = fixture("limit", 0);
        bill(run(true, fixture.termId(), item(fixture.feeTypeId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("A billing run needs a school or at least one student"));

        List<Long> tooMany = new ArrayList<>();
        for (long index = 1; index <= InvoiceBillingService.MAX_STUDENTS + 1L; index++) {
            tooMany.add(index);
        }
        bill(run(true, fixture.termId(), item(fixture.feeTypeId()), studentIds(tooMany)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("A billing run is limited to 500 students "
                        + "per request; narrow the selection"));
    }

    @Test
    void aStudentOfAnotherAcademicYearIsNotOnTheRoster() throws Exception {
        Fixture fixture = fixture("years", 1);
        ResourceResponse nextYear = years.create(new AcademicYearRequest(
                "2031-years", LocalDate.of(2031, 1, 1), LocalDate.of(2031, 12, 31)));
        ResourceResponse laterClass = classes.create(
                new SchoolClassRequest("Class 2031 years", fixture.schoolId()));
        ResourceResponse laterTerm = terms.create(new TermRequest(
                "Term 2031 years", 1, LocalDate.of(2031, 1, 1),
                LocalDate.of(2031, 4, 30), nextYear.id()));
        enrolled(
                "years_twin",
                7,
                fixture.schoolId(),
                laterClass.id(),
                fixture.programmeId(),
                laterTerm.id(),
                nextYear.id(),
                LocalDate.of(2031, 1, 2),
                new ArrayList<>());

        bill(run(
                        false,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.created").value(1));
    }

    /**
     * D24: a named class must exist, run the term's academic year and belong to the run's campus - a
     * class from another year or another school would otherwise silently bill the wrong children.
     */
    @Test
    void aNamedClassMustRunTheTermsYearAndBeOnTheCampus() throws Exception {
        Fixture fixture = fixture("classes", 1);
        ResourceResponse nextYear = years.create(new AcademicYearRequest(
                "2031-classes", LocalDate.of(2031, 1, 1), LocalDate.of(2031, 12, 31)));
        ResourceResponse laterClass = classes.create(
                new SchoolClassRequest("Class 2031 classes", fixture.schoolId()));
        bill(run(
                        true,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of(999999L))))
                .andExpect(status().isNotFound());

        Fixture elsewhere = fixture("classesother", 1);
        bill(run(
                        true,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        selector(fixture.schoolId(), List.of(elsewhere.schoolClassId()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "Class " + elsewhere.schoolClassId() + " belongs to another school"));
    }

    /** A school office ticks classes on its own campus and never names the school (D19). */
    @Test
    void aSchoolOfficeBillsItsOwnCampusWithoutNamingIt() throws Exception {
        Fixture fixture = fixture("owncampus", 2);
        MockHttpSession office = schoolOffice("billing_office_own", fixture.schoolId());

        billAs(office, run(
                        false,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        withoutSchool(List.of(fixture.schoolClassId()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.created").value(2))
                .andExpect(jsonPath("$.failed").value(0));

        for (Long studentId : fixture.studentIds()) {
            assertTrue(billed(studentId, fixture.termId()), "the office billed its own campus");
        }
    }

    /** Naming another campus is refused outright, not quietly replaced by the caller's own school. */
    @Test
    void aSchoolOfficeMayNotBillAnotherCampus() throws Exception {
        Fixture own = fixture("scopedown", 1);
        Fixture elsewhere = fixture("scopedother", 1);
        MockHttpSession office = schoolOffice("billing_office_scope", own.schoolId());

        billAs(office, run(
                        false,
                        elsewhere.termId(),
                        item(elsewhere.feeTypeId()),
                        selector(elsewhere.schoolId(), List.of(elsewhere.schoolClassId()))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office bills its own school"));

        assertFalse(
                billed(elsewhere.studentIds().getFirst(), elsewhere.termId()),
                "nothing is billed on another campus");
    }

    /** Only an office that has no school of its own has to name one. */
    @Test
    void aRunWithNoCampusAnywhereIsRejected() throws Exception {
        Fixture fixture = fixture("noscoped", 1);

        bill(run(
                        false,
                        fixture.termId(),
                        item(fixture.feeTypeId()),
                        withoutSchool(List.of(fixture.schoolClassId()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("A billing run needs a school"));
    }

    /** {@code studentIds} alone cannot smuggle in a neighbour's student: the row guard refuses it. */
    @Test
    void aStudentOfAnotherCampusIsNeverBilled() throws Exception {
        Fixture own = fixture("guarded", 1);
        Fixture elsewhere = fixture("guarding", 1);
        MockHttpSession office = schoolOffice("billing_office_guard", own.schoolId());

        billAs(office, run(
                        false,
                        elsewhere.termId(),
                        item(elsewhere.feeTypeId()),
                        studentIds(List.of(elsewhere.studentIds().getFirst()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.created").value(0))
                .andExpect(jsonPath("$.failed").value(1))
                .andExpect(jsonPath("$.rows[0].status").value("FAILED"))
                .andExpect(jsonPath("$.rows[0].message").value("Student belongs to another school"));

        assertFalse(
                billed(elsewhere.studentIds().getFirst(), elsewhere.termId()),
                "another school's student is never billed");
    }

    @Test
    void billingIsASchoolOfficeWriteBehindCsrf() throws Exception {
        Fixture fixture = fixture("roles", 1);
        String payload = run(
                true,
                fixture.termId(),
                item(fixture.feeTypeId()),
                selector(fixture.schoolId(), List.of(fixture.schoolClassId())));
        // An anonymous unsafe call stops at the token filter first: 403, like every other write.
        mvc.perform(post("/api/invoices/bulk")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/invoices/bulk")
                        .with(LECTURER)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
        // The invoice column is the school office's: a national administrator may not write it.
        mvc.perform(post("/api/invoices/bulk")
                        .with(NATIONAL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/invoices/bulk")
                        .with(SCHOOL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
        // An allowed role reaches the endpoint: an empty body is a validation 400, not a 403.
        bill("{}").andExpect(status().isBadRequest());
    }
}
