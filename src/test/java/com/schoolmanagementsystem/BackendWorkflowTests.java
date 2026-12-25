package com.schoolmanagementsystem;

import com.schoolmanagementsystem.dto.*;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.*;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.service.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class BackendWorkflowTests {
    @Autowired SchoolService schools;
    @Autowired ZoneService zones;
    @Autowired RoleService roles;
    @Autowired UserService users;
    @Autowired AcademicYearService years;
    @Autowired TermService terms;
    @Autowired ProgrammeService programmes;
    @Autowired CourseService courses;
    @Autowired SchoolClassService classes;
    @Autowired StaffService staff;
    @Autowired StudentService students;
    @Autowired StudentEnrollmentService enrollments;
    @Autowired StudentClassPlacementService placements;
    @Autowired ClassCourseService classCourses;
    @Autowired AttendanceSessionService sessions;
    @Autowired AttendanceRecordService attendance;
    @Autowired CourseworkResultService coursework;
    @Autowired AnnualExamResultService annualResults;
    @Autowired ProgressionService progression;
    @Autowired FeeTypeService feeTypes;
    @Autowired FeeStructureService feeStructures;
    @Autowired InvoiceService invoices;
    @Autowired PaymentService payments;
    @Autowired UserRepository userRepository;
    @Autowired RoleRepository roleRepository;
    @Autowired WebApplicationContext webContext;
    @Autowired RequestMappingHandlerMapping mappings;
    @Autowired JdbcTemplate jdbcTemplate;

    /** Every MockMvc request now crosses the real filter chain, so each one needs a principal. */
    private static final RequestPostProcessor ADMIN = user("admin").roles("NATIONAL_ADMIN", "ZONAL_ADMIN", "SCHOOL_ADMIN");

    private MockMvc mvc() {
        return MockMvcBuilders.webAppContextSetup(webContext).apply(springSecurity()).build();
    }

    private static MockHttpServletRequestBuilder adminGet(String url) {
        return get(url).with(ADMIN);
    }

    private static MockHttpServletRequestBuilder adminPost(String url) {
        return post(url).with(ADMIN).with(csrf());
    }

    private static MockHttpServletRequestBuilder adminDelete(String url) {
        return delete(url).with(ADMIN).with(csrf());
    }

    private static MockHttpServletRequestBuilder adminPut(String url) {
        return put(url).with(ADMIN).with(csrf());
    }

    /** The canonical roles are seeded at start-up; tests only look them up. */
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

    record Fixture(Long schoolId, Long studentId, Long termId, Long classCourseId, Long sessionId) {}

    private Fixture fixture(String suffix) {
        ResourceResponse school = schools.create(new SchoolRequest(
                "School " + suffix, "school" + suffix + "@example.com", null, null, StatusEnum.ACTIVE));
        Long studentRole = roleId(RoleEnum.STUDENT);
        Long lecturerRole = roleId(RoleEnum.LECTURER);
        ResourceResponse studentUser = users.create(
                new UserRequest("student_" + suffix, "password1", studentRole));
        ResourceResponse lecturerUser = users.create(
                new UserRequest("lecturer_" + suffix, "password1", lecturerRole));
        ResourceResponse student = students.create(new StudentRequest(
                "Jane", "Doe", "student" + suffix + "@example.com", null, null,
                school.id(), studentUser.id()));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2026-" + suffix, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse term = terms.create(new TermRequest(
                "Term 1", 1, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 4, 30), year.id()));
        ResourceResponse programme = programmes.create(
                new ProgrammeRequest("P" + suffix, "Programme " + suffix, 3));
        ResourceResponse course = courses.create(new CourseRequest("C" + suffix, "Course " + suffix));
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Class " + suffix, school.id()));
        ResourceResponse lecturer = staff.create(new StaffRequest(
                "John", "Smith", 'M', "lecturer" + suffix + "@example.com", null,
                StaffType.LECTURER, lecturerUser.id(), school.id()));
        ResourceResponse enrollment = enrollments.create(new StudentEnrollmentRequest(
                student.id(), programme.id(), year.id(), 1, LocalDate.of(2026, 1, 2), null,
                schoolClass.id()));
        placements.create(new StudentClassPlacementRequest(
                enrollment.id(), term.id(), schoolClass.id(), false));
        ResourceResponse classCourse = classCourses.create(
                new ClassCourseRequest(schoolClass.id(), term.id(), course.id(), lecturer.id()));
        ResourceResponse session = sessions.create(new AttendanceSessionRequest(
                classCourse.id(), LocalDate.of(2026, 2, 1)));
        return new Fixture(school.id(), student.id(), term.id(), classCourse.id(), session.id());
    }

    @Test
    void flywayCreatesSchemaThatHibernateValidates() {
        Integer migrations = jdbcTemplate.queryForObject(
                "select count(*) from flyway_schema_history where success = true", Integer.class);
        assertNotNull(migrations);
        assertTrue(migrations >= 1);
        assertNotNull(jdbcTemplate.queryForObject("select count(*) from invoices", Integer.class));
    }

    @Test
    @Transactional
    void progressesAcrossAClassTransferAndReviewsAGraduationCorrection() {
        LocalDate start = LocalDate.of(2090, 1, 1);
        LocalDate transferOn = start.plusMonths(2);
        ResourceResponse school = schools.create(new SchoolRequest(
                "Progression School", null, null, null, StatusEnum.ACTIVE));
        ResourceResponse student = studentIn(school, "auto_progress_student", "Progression");
        ResourceResponse lecturerUser = users.create(new UserRequest(
                "auto_progress_lecturer", "password1", roleId(RoleEnum.LECTURER)));
        ResourceResponse lecturer = staff.create(new StaffRequest(
                "Annual", "Lecturer", 'M', "annual@example.test", null,
                StaffType.LECTURER, lecturerUser.id(), school.id()));
        ResourceResponse programme = programmes.create(new ProgrammeRequest("AUTO", "Automatic", 2));
        ResourceResponse firstYear = years.create(new AcademicYearRequest("2090", start, start.plusYears(1).minusDays(1)));
        ResourceResponse firstTerm = terms.create(new TermRequest("First term", 1, start, start.plusMonths(4), firstYear.id()));
        ResourceResponse firstClass = classes.create(new SchoolClassRequest("Before transfer", school.id()));
        ResourceResponse secondClass = classes.create(new SchoolClassRequest("After transfer", school.id()));
        ResourceResponse firstCourse = courses.create(new CourseRequest("AUTO1", "First course"));
        ResourceResponse secondCourse = courses.create(new CourseRequest("AUTO2", "Second course"));
        ResourceResponse firstOffering = classCourses.create(new ClassCourseRequest(
                firstClass.id(), firstTerm.id(), firstCourse.id(), lecturer.id()));
        ResourceResponse secondOffering = classCourses.create(new ClassCourseRequest(
                secondClass.id(), firstTerm.id(), secondCourse.id(), lecturer.id()));
        ResourceResponse enrollment = enrollments.create(new StudentEnrollmentRequest(
                student.id(), programme.id(), firstYear.id(), 1, start, null, firstClass.id()));

        enrollments.transfer(enrollment.id(), secondClass.id(), transferOn);
        ResourceResponse before = sessions.create(new AttendanceSessionRequest(firstOffering.id(), transferOn.minusDays(1)));
        ResourceResponse after = sessions.create(new AttendanceSessionRequest(secondOffering.id(), transferOn));
        assertEquals(student.id(), sessions.roster(before.id()).getFirst().id());
        assertEquals(student.id(), sessions.roster(after.id()).getFirst().id());

        var pass = BigDecimal.valueOf(70);
        var fail = BigDecimal.valueOf(40);
        var maximum = BigDecimal.valueOf(100);
        annualResults.create(new AnnualExamResultRequest(enrollment.id(), firstCourse.id(), pass, maximum));
        assertNull(progression.summary(enrollment.id()).status());
        ResourceResponse failed = annualResults.create(new AnnualExamResultRequest(
                enrollment.id(), secondCourse.id(), fail, maximum));
        assertNull(progression.summary(enrollment.id()).status());
        annualResults.update(failed.id(), new AnnualExamResultRequest(enrollment.id(), secondCourse.id(), pass, maximum));
        assertEquals(ProgressionDecisionStatus.AWAITING_NEXT_YEAR, progression.summary(enrollment.id()).status());

        LocalDate nextStart = start.plusYears(1);
        ResourceResponse nextYear = years.create(new AcademicYearRequest("2091", nextStart, nextStart.plusYears(1).minusDays(1)));
        ProgressionSummary promotion = progression.summary(enrollment.id());
        assertEquals(ProgressionDecisionStatus.PROMOTED, promotion.status());
        assertEquals(2, enrollments.get(promotion.nextEnrollmentId()).fields().get("studyYear"));
        assertEquals(2, enrollments.history(enrollment.id()).years().size());
        assertEquals(2, enrollments.history(enrollment.id()).assignments().size());

        ResourceResponse nextTerm = terms.create(new TermRequest("First term", 1, nextStart, nextStart.plusMonths(4), nextYear.id()));
        classCourses.create(new ClassCourseRequest(secondClass.id(), nextTerm.id(), secondCourse.id(), lecturer.id()));
        var graduationRequest = new AnnualExamResultRequest(promotion.nextEnrollmentId(), secondCourse.id(), pass, maximum);
        ResourceResponse finalResult = annualResults.create(graduationRequest);
        assertEquals(ProgressionDecisionStatus.GRADUATED, progression.summary(promotion.nextEnrollmentId()).status());
        assertEquals(EnrollmentStatus.COMPLETED, enrollments.get(enrollment.id()).fields().get("status"));
        annualResults.update(finalResult.id(), new AnnualExamResultRequest(
                promotion.nextEnrollmentId(), secondCourse.id(), fail, maximum));
        ProgressionSummary review = progression.summary(promotion.nextEnrollmentId());
        assertEquals(ProgressionDecisionStatus.REVIEW_REQUIRED, review.status());
        assertEquals(EnrollmentStatus.COMPLETED, enrollments.get(enrollment.id()).fields().get("status"));
        progression.review(review.decisionId(), new ProgressionReviewRequest("REVERSE", "Corrected final mark"));
        assertEquals(EnrollmentStatus.ENROLLED, enrollments.get(enrollment.id()).fields().get("status"));
    }

    @Test
    @Transactional
    void reEnrollsAnInterruptedStudentInTheSameYearWithSeparateHistory() {
        LocalDate start = LocalDate.now().minusMonths(3);
        ResourceResponse school = schools.create(new SchoolRequest(
                "Return School", null, null, null, StatusEnum.ACTIVE));
        ResourceResponse student = studentIn(school, "returning_student", "Returning");
        ResourceResponse programme = programmes.create(new ProgrammeRequest("RETURN", "Return programme", 2));
        ResourceResponse year = years.create(new AcademicYearRequest("Return year", start, start.plusYears(1)));
        ResourceResponse initialClass = classes.create(new SchoolClassRequest("Initial", school.id()));
        ResourceResponse returnClass = classes.create(new SchoolClassRequest("Return", school.id()));
        ResourceResponse initial = enrollments.create(new StudentEnrollmentRequest(
                student.id(), programme.id(), year.id(), 1, start, null, initialClass.id()));
        LocalDate deferredOn = start.plusMonths(1);
        enrollments.interrupt(initial.id(), EnrollmentStatus.DEFERRED, deferredOn);
        StudentEnrollmentRequest returnRequest = new StudentEnrollmentRequest(
                student.id(), programme.id(), year.id(), 1, start.plusMonths(2), null, returnClass.id());
        assertThrows(ConflictException.class, () -> enrollments.create(returnRequest));
        ResourceResponse returned = enrollments.reEnroll(initial.id(), returnRequest);
        assertEquals(initial.fields().get("programmeEnrollmentId"), returned.fields().get("previousEnrollmentId"));
        assertEquals(returnClass.id(), returned.fields().get("schoolClassId"));
        assertEquals(deferredOn, enrollments.history(initial.id()).assignments().getFirst().endDate());
        assertEquals(EnrollmentStatus.DEFERRED, enrollments.get(initial.id()).fields().get("status"));
        assertThrows(ConflictException.class, () -> enrollments.reEnroll(initial.id(), returnRequest));
    }

    /**
     * A school belongs to a zone (D12): the request names it by bare id, the response carries a
     * `Reference`, an omitted id keeps the stored zone, and a school created without one is unscoped
     * until a zonal administrator edits it. This is the contract the schools form and table read.
     */
    @Test
    @Transactional
    void scopesASchoolToAZoneAndKeepsItWhenTheRequestOmitsIt() {
        ResourceResponse north = zones.create(
                new ZoneRequest("North Zone", null, null, null, StatusEnum.ACTIVE));
        ResourceResponse south = zones.create(
                new ZoneRequest("South Zone", null, null, null, StatusEnum.ACTIVE));

        ResourceResponse scoped = schools.create(new SchoolRequest(
                "Scoped School", null, null, null, StatusEnum.ACTIVE, north.id()));
        Reference scopedZone = (Reference) scoped.fields().get("zone");
        assertEquals(north.id(), scopedZone.id());
        assertEquals("North Zone", scopedZone.label());

        // An edit that says nothing about the zone keeps the stored one.
        ResourceResponse kept = schools.update(scoped.id(), new SchoolRequest(
                "Scoped School", null, null, null, StatusEnum.ACTIVE));
        assertEquals(north.id(), ((Reference) kept.fields().get("zone")).id());

        ResourceResponse moved = schools.update(scoped.id(), new SchoolRequest(
                "Scoped School", null, null, null, StatusEnum.ACTIVE, south.id()));
        assertEquals("South Zone", ((Reference) moved.fields().get("zone")).label());

        ResourceResponse unscoped = schools.create(new SchoolRequest(
                "Unscoped School", null, null, null, StatusEnum.ACTIVE));
        assertNull(unscoped.fields().get("zone"));
    }

    /**
     * The zone-to-school mapping (D21): one body-less, idempotent command puts a school in a zone, the
     * same command again is a no-op, another zone moves it, and an unknown zone, a soft-deleted zone
     * or an unknown school is a 404.
     */
    @Test
    @Transactional
    void assignsASchoolToAZoneThroughTheZone() throws Exception {
        ResourceResponse east = zones.create(
                new ZoneRequest("East Zone", null, null, null, StatusEnum.ACTIVE));
        ResourceResponse west = zones.create(
                new ZoneRequest("West Zone", null, null, null, StatusEnum.ACTIVE));
        ResourceResponse retired = zones.create(
                new ZoneRequest("Retired Zone", null, null, null, StatusEnum.ACTIVE));
        zones.delete(retired.id());
        ResourceResponse school = schools.create(new SchoolRequest(
                "Mapped School", null, null, null, StatusEnum.ACTIVE));

        MockMvc mvc = mvc();
        mvc.perform(adminPut("/api/zones/" + east.id() + "/schools/" + school.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(school.id()))
                .andExpect(jsonPath("$.fields.zone.id").value(east.id()))
                .andExpect(jsonPath("$.fields.zone.label").value("East Zone"));
        mvc.perform(adminPut("/api/zones/" + east.id() + "/schools/" + school.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fields.zone.id").value(east.id()));
        mvc.perform(adminPut("/api/zones/" + west.id() + "/schools/" + school.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fields.zone.label").value("West Zone"));

        mvc.perform(adminPut("/api/zones/999999/schools/" + school.id()))
                .andExpect(status().isNotFound());
        mvc.perform(adminPut("/api/zones/" + retired.id() + "/schools/" + school.id()))
                .andExpect(status().isNotFound());
        mvc.perform(adminPut("/api/zones/" + west.id() + "/schools/999999"))
                .andExpect(status().isNotFound());
    }

    /**
     * `?zoneId=` on the schools list (D21): the schools of one zone and nothing else, so the
     * "Schools in this zone" dialog reads one page of exactly its members.
     */
    @Test
    @Transactional
    void filtersSchoolsByZone() throws Exception {
        ResourceResponse north = zones.create(
                new ZoneRequest("North Filter Zone", null, null, null, StatusEnum.ACTIVE));
        ResourceResponse south = zones.create(
                new ZoneRequest("South Filter Zone", null, null, null, StatusEnum.ACTIVE));
        ResourceResponse inNorth = schools.create(new SchoolRequest(
                "North Filter School", null, null, null, StatusEnum.ACTIVE, north.id()));
        schools.create(new SchoolRequest(
                "South Filter School", null, null, null, StatusEnum.ACTIVE, south.id()));
        schools.create(new SchoolRequest("Loose Filter School", null, null, null, StatusEnum.ACTIVE));

        MockMvc mvc = mvc();
        mvc.perform(adminGet("/api/schools").param("zoneId", north.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(inNorth.id()));
        mvc.perform(adminGet("/api/schools").param("zoneId", "999999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    /**
     * `status` is optional on create (`DomainSupport.statusOrDefault`): a new school or zone is
     * `ACTIVE`, and an edit that says nothing about it keeps the status the row already had.
     */
    @Test
    @Transactional
    void defaultsAnOmittedStatusAndKeepsTheStoredOne() {
        ResourceResponse zone = zones.create(new ZoneRequest("Status Zone", null, null, null, null));
        assertEquals(StatusEnum.ACTIVE, zone.fields().get("status"));
        ResourceResponse school = schools.create(
                new SchoolRequest("Status School", null, null, null, null));
        assertEquals(StatusEnum.ACTIVE, school.fields().get("status"));

        zones.update(zone.id(), new ZoneRequest("Status Zone", null, null, null, StatusEnum.INACTIVE));
        ResourceResponse keptZone = zones.update(
                zone.id(), new ZoneRequest("Status Zone", null, null, null, null));
        assertEquals(StatusEnum.INACTIVE, keptZone.fields().get("status"));
        ResourceResponse keptSchool = schools.update(
                school.id(), new SchoolRequest("Status School", null, null, null, null));
        assertEquals(StatusEnum.ACTIVE, keptSchool.fields().get("status"));
    }

    @Test
    @Transactional
    void enforcesAcademicAttendanceAndResultRules() {
        Fixture fixture = fixture("A");
        ResourceResponse record = attendance.create(new AttendanceRecordRequest(
                fixture.sessionId(), fixture.studentId(), true));
        assertEquals(true, record.fields().get("present"));
        assertThrows(ConflictException.class, () -> attendance.create(
                new AttendanceRecordRequest(fixture.sessionId(), fixture.studentId(), false)));

        ResourceResponse pass = coursework.create(new CourseworkResultRequest(
                fixture.studentId(), fixture.classCourseId(),
                new BigDecimal("50"), new BigDecimal("100")));
        assertEquals(ResultStatus.PASS, pass.fields().get("status"));
        assertThrows(BusinessValidationException.class, () -> coursework.update(
                pass.id(), new CourseworkResultRequest(
                        fixture.studentId(), fixture.classCourseId(),
                        new BigDecimal("101"), new BigDecimal("100"))));
        assertThrows(BusinessValidationException.class, () -> years.create(
                new AcademicYearRequest(
                        "Bad", LocalDate.of(2026, 2, 1), LocalDate.of(2026, 1, 1))));
    }

    @Test
    void recalculatesInvoicesWhenPaymentsChangeOrMove() {
        Fixture first = fixture("B1");
        Fixture second = fixture("B2");
        ResourceResponse type = feeTypes.create(new FeeTypeRequest("TUITION_B", "Tuition"));
        InvoiceResponse firstInvoice = createInvoice(first, type.id(), "100", CurrencyEnum.USD);
        InvoiceResponse secondInvoice = createInvoice(second, type.id(), "100", CurrencyEnum.USD);

        ResourceResponse payment = payments.create(new PaymentRequest(
                firstInvoice.id(), new BigDecimal("40"), null, PaymentStatus.COMPLETED));
        assertEquals(new BigDecimal("40.00"), invoices.get(firstInvoice.id()).amountPaid());

        payments.update(payment.id(), new PaymentRequest(
                secondInvoice.id(), new BigDecimal("100"),
                (String) payment.fields().get("receiptNumber"), PaymentStatus.COMPLETED));
        assertEquals(BigDecimal.ZERO.setScale(2), invoices.get(firstInvoice.id()).amountPaid());
        assertEquals(InvoiceStatus.PAID, invoices.get(secondInvoice.id()).status());

        payments.delete(payment.id());
        assertEquals(InvoiceStatus.UNPAID, invoices.get(secondInvoice.id()).status());
        assertThrows(NotFoundException.class, () -> payments.get(payment.id()));
    }

    @Test
    void excludesPendingPaymentsAndProtectsPaidInvoiceCurrency() {
        Fixture fixture = fixture("C");
        ResourceResponse type = feeTypes.create(new FeeTypeRequest("TUITION_C", "Tuition"));
        InvoiceResponse invoice = createInvoice(fixture, type.id(), "100", CurrencyEnum.USD);

        payments.create(new PaymentRequest(
                invoice.id(), new BigDecimal("90"), null, PaymentStatus.PENDING));
        assertEquals(BigDecimal.ZERO.setScale(2), invoices.get(invoice.id()).amountPaid());

        payments.create(new PaymentRequest(
                invoice.id(), new BigDecimal("20"), null, PaymentStatus.COMPLETED));
        assertThrows(BusinessValidationException.class, () -> invoices.update(
                invoice.id(), new InvoiceRequest(
                        fixture.studentId(), fixture.termId(), CurrencyEnum.ZAR,
                        List.of(new InvoiceItemRequest(type.id(), new BigDecimal("100"))))));
    }

    @Test
    void multipliesInvoiceLineUnitPriceByPositiveWholeQuantity() {
        Fixture fixture = fixture("QUANTITY");
        ResourceResponse type = feeTypes.create(new FeeTypeRequest("QUANTITY_FEE", "Quantity fee"));
        InvoiceResponse invoice = invoices.create(new InvoiceRequest(
                fixture.studentId(), fixture.termId(), CurrencyEnum.USD,
                List.of(new InvoiceItemRequest(type.id(), new BigDecimal("12.50"),
                        new BigDecimal("3")))));

        assertEquals(new BigDecimal("37.50"), invoice.totalAmount());
        assertEquals(3, invoice.items().getFirst().quantity());
        assertEquals(new BigDecimal("12.50"), invoice.items().getFirst().unitPrice());
        assertEquals(new BigDecimal("37.50"), invoice.items().getFirst().amount());

        Fixture defaultFixture = fixture("QUANTITY_DEFAULT");
        InvoiceResponse defaulted = invoices.create(new InvoiceRequest(
                defaultFixture.studentId(), defaultFixture.termId(), CurrencyEnum.USD,
                List.of(new InvoiceItemRequest(
                        feeTypes.create(new FeeTypeRequest("QUANTITY_DEFAULT", "Default quantity")).id(),
                        new BigDecimal("7.00")))));
        assertEquals(1, defaulted.items().getFirst().quantity());
        assertEquals(new BigDecimal("7.00"), defaulted.totalAmount());

        assertThrows(BusinessValidationException.class, () -> invoices.create(new InvoiceRequest(
                fixture.studentId(), fixture.termId(), CurrencyEnum.USD,
                List.of(new InvoiceItemRequest(type.id(), new BigDecimal("10"),
                        new BigDecimal("1.5"))))));
        assertThrows(BusinessValidationException.class, () -> invoices.create(new InvoiceRequest(
                fixture.studentId(), fixture.termId(), CurrencyEnum.USD,
                List.of(new InvoiceItemRequest(type.id(), new BigDecimal("10"),
                        new BigDecimal("0"))))));

        payments.create(new PaymentRequest(invoice.id(), new BigDecimal("20"), null, PaymentStatus.COMPLETED));
        assertThrows(BusinessValidationException.class, () -> invoices.update(invoice.id(),
                new InvoiceRequest(fixture.studentId(), fixture.termId(), CurrencyEnum.USD,
                        List.of(new InvoiceItemRequest(type.id(), new BigDecimal("10"),
                                new BigDecimal("1"))))));
        InvoiceResponse updated = invoices.update(invoice.id(),
                new InvoiceRequest(fixture.studentId(), fixture.termId(), CurrencyEnum.USD,
                        List.of(new InvoiceItemRequest(type.id(), new BigDecimal("10"),
                                new BigDecimal("3")))));
        assertEquals(new BigDecimal("30.00"), updated.totalAmount());
        assertEquals(new BigDecimal("20.00"), updated.amountPaid());
        assertEquals(new BigDecimal("10.00"), updated.balance());
    }

    @Test
    void serializesConcurrentCompletedPayments() throws Exception {
        Fixture fixture = fixture("LOCK");
        ResourceResponse type = feeTypes.create(new FeeTypeRequest("LOCK_FEE", "Lock fee"));
        InvoiceResponse invoice = createInvoice(fixture, type.id(), "100", CurrencyEnum.USD);
        CountDownLatch start = new CountDownLatch(1);

        try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
            Future<Boolean> first = executor.submit(() -> attemptPayment(invoice.id(), "LOCK-1", start));
            Future<Boolean> second = executor.submit(() -> attemptPayment(invoice.id(), "LOCK-2", start));
            start.countDown();
            assertEquals(1, (first.get() ? 1 : 0) + (second.get() ? 1 : 0));
        }

        assertEquals(new BigDecimal("60.00"), invoices.get(invoice.id()).amountPaid());
        assertEquals(InvoiceStatus.PARTIALLY_PAID, invoices.get(invoice.id()).status());
    }

    private boolean attemptPayment(Long invoiceId, String receipt, CountDownLatch start)
            throws InterruptedException {
        start.await();
        try {
            payments.create(new PaymentRequest(
                    invoiceId, new BigDecimal("60"), receipt, PaymentStatus.COMPLETED));
            return true;
        } catch (BusinessValidationException expected) {
            return false;
        }
    }

    @Test
    @Transactional
    void normalizesUniqueValuesHashesPasswordsAndSoftDeletes() {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Soft Delete School", null, null, null, StatusEnum.ACTIVE));
        Long role = roleId(RoleEnum.NATIONAL_ADMIN);
        ResourceResponse user = users.create(new UserRequest(" admin_soft ", "password1", role));
        User storedUser = userRepository.findById(user.id()).orElseThrow();
        assertEquals("admin_soft", storedUser.getUsername());
        assertNotEquals("password1", storedUser.getPassword());
        assertTrue(storedUser.getPassword().startsWith("$2"));
        // Roles are reference data (D10a): anything outside RoleEnum is a 400, not a silent dead end.
        assertThrows(BusinessValidationException.class,
                () -> roles.create(new RoleRequest("ADMIN_SOFT")));

        courses.create(new CourseRequest(" code-1 ", "Course"));
        assertThrows(ConflictException.class,
                () -> courses.create(new CourseRequest("CODE-1", "Duplicate")));

        schools.delete(school.id());
        assertThrows(NotFoundException.class, () -> schools.get(school.id()));
    }

    @Test
    void exposesAllRoutesAndStableValidationContracts() throws Exception {
        Set<String> patterns = mappings.getHandlerMethods().keySet().stream()
                .flatMap(info -> info.getPatternValues().stream())
                .collect(Collectors.toSet());
        for (String route : List.of(
                "/api/schools", "/api/roles", "/api/users", "/api/academic-years",
                "/api/terms", "/api/programmes", "/api/courses", "/api/school-classes",
                "/api/staff", "/api/students",
                "/api/student-enrollments", "/api/class-courses", "/api/attendance-sessions",
                "/api/attendance-records", "/api/coursework-results", "/api/annual-exam-results",
                "/api/fee-types", "/api/fee-structures", "/api/invoices", "/api/payments")) {
            assertTrue(patterns.contains(route), "Missing route " + route);
            assertCrudRoute(route);
        }

        MockMvc mvc = mvc();
        mvc.perform(adminPost("/api/schools")
                        .contentType("application/json")
                        .content("{\"name\":\"HTTP School\",\"status\":\"ACTIVE\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.resource").value("school"))
                .andExpect(jsonPath("$.fields.name").value("HTTP School"))
                .andExpect(jsonPath("$.audit.active").value(true));
        mvc.perform(adminPost("/api/schools")
                        .contentType("application/json")
                        .content("{\"name\":\"\",\"status\":\"ACTIVE\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message.name").exists());
        mvc.perform(adminGet("/api/schools").param("sort", "password,asc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
        mvc.perform(adminGet("/api/student-enrollments").param("status", "unknown"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        Fixture fixture = fixture("FILTER");
        mvc.perform(adminGet("/api/students")
                        .param("schoolId", fixture.schoolId().toString())
                        .param("sort", "studentNumber,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(fixture.studentId()));
    }

    @Test
    void wrapsFrameworkErrorsInTheApiErrorEnvelope() throws Exception {
        MockMvc mvc = mvc();
        mvc.perform(adminPost("/api/schools")
                        .contentType("application/json")
                        .content("{\"name\": \"unterminated"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Malformed or unreadable request body"))
                .andExpect(jsonPath("$.path").value("/api/schools"));
        mvc.perform(adminDelete("/api/schools"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405))
                .andExpect(jsonPath("$.error").value("Method Not Allowed"))
                .andExpect(jsonPath("$.path").value("/api/schools"));
        mvc.perform(adminGet("/api/no-such-resource"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.path").value("/api/no-such-resource"));
    }

    @Test
    void filtersTermsByAcademicYear() throws Exception {
        ResourceResponse currentYear = years.create(new AcademicYearRequest(
                "2026-TF", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse nextYear = years.create(new AcademicYearRequest(
                "2027-TF", LocalDate.of(2027, 1, 1), LocalDate.of(2027, 12, 31)));
        ResourceResponse firstTerm = terms.create(new TermRequest(
                "Term 1", 1, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 6, 30), currentYear.id()));
        terms.create(new TermRequest(
                "Term 1", 1, LocalDate.of(2027, 1, 1), LocalDate.of(2027, 6, 30), nextYear.id()));

        MockMvc mvc = mvc();
        mvc.perform(adminGet("/api/terms")
                        .param("academicYearId", currentYear.id().toString())
                        .param("sort", "termNumber,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(firstTerm.id()));
        mvc.perform(adminGet("/api/terms").param("academicYearId", "999999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    /**
     * The calendar and the price list are national (decision D13): neither carries a school, so a name
     * or a `(feeType, currency)` pair is unique across the whole country and a repeat is a clean 409.
     */
    @Test
    void keepsTheCalendarAndPriceListNational() {
        years.create(new AcademicYearRequest(
                "2028-NATIONAL", LocalDate.of(2028, 1, 1), LocalDate.of(2028, 12, 31)));
        assertThrows(ConflictException.class, () -> years.create(new AcademicYearRequest(
                "2028-national", LocalDate.of(2028, 1, 1), LocalDate.of(2028, 12, 31))));

        ResourceResponse type = feeTypes.create(new FeeTypeRequest("NATIONAL_FEE", "National fee"));
        feeStructures.create(
                new FeeStructureRequest(type.id(), new BigDecimal("10.00"), CurrencyEnum.USD));
        assertThrows(ConflictException.class, () -> feeStructures.create(
                new FeeStructureRequest(type.id(), new BigDecimal("20.00"), CurrencyEnum.USD)));
    }

    @Test
    void filtersStudentEnrollmentsByClassAndYear() throws Exception {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Enrollment School", null, null, null, StatusEnum.ACTIVE));
        Long role = roleId(RoleEnum.STUDENT);
        ResourceResponse user = users.create(
                new UserRequest("enrollment_student", "password1", role));
        ResourceResponse student = students.create(new StudentRequest(
                "Ada", "Lovelace", "ada.enrollment@example.com", null, null,
                school.id(), user.id()));
        ResourceResponse programme =
                programmes.create(new ProgrammeRequest("ENR", "Programme ENR", 3));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2026-ENR", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Class ENR", school.id()));
        // One continuous enrollment stores the student's history across academic years.
        ResourceResponse firstEnrollment = enrollments.create(new StudentEnrollmentRequest(
                student.id(), programme.id(), year.id(), 1, LocalDate.of(2026, 1, 2), null,
                schoolClass.id()));

        MockMvc mvc = mvc();
        mvc.perform(adminGet("/api/student-enrollments")
                        .param("programmeId", programme.id().toString())
                        .param("academicYearId", year.id().toString())
                        .param("sort", "enrollmentDate,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(firstEnrollment.id()))
                .andExpect(jsonPath("$.content[0].fields.programme.id").value(programme.id()))
                .andExpect(jsonPath("$.content[0].fields.academicYear.id").value(year.id()))
                .andExpect(jsonPath("$.content[0].fields.status").value("ENROLLED"));
        mvc.perform(adminGet("/api/student-enrollments")
                        .param("studentId", student.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(adminGet("/api/student-enrollments")
                        .param("programmeId", "999999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    /**
     * D23/D24: the study year lives on the enrolment, not on the class, so two students of one class
     * can sit at different levels (a repeater next to a promoted classmate). The level is required,
     * positive and bounded by the programme's duration, the enrolment's academic year must lie inside
     * the class's own range (the rule class-academic-years used to carry), one enrolment per student
     * and academic year is a 409, and the list sorts by the level.
     */
    @Test
    void placesEachStudentAtItsOwnStudyYear() throws Exception {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Study Year School", null, null, null, StatusEnum.ACTIVE));
        ResourceResponse programme =
                programmes.create(new ProgrammeRequest("STY", "Programme STY", 2));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2026-STY", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse repeater = studentIn(school, "study_repeater", "Repeater");
        ResourceResponse advanced = studentIn(school, "study_advanced", "Advanced");
        ResourceResponse newcomer = studentIn(school, "study_newcomer", "Newcomer");
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Class STY", school.id()));

        ResourceResponse first = enrollments.create(new StudentEnrollmentRequest(
                repeater.id(), programme.id(), year.id(), 1, LocalDate.of(2026, 1, 2), null,
                schoolClass.id()));
        enrollments.create(new StudentEnrollmentRequest(
                advanced.id(), programme.id(), year.id(), 2, LocalDate.of(2026, 1, 2), null,
                schoolClass.id()));
        assertEquals(1, first.fields().get("studyYear"));

        // The level cannot go past the programme's duration.
        BusinessValidationException tooHigh = assertThrows(BusinessValidationException.class,
                () -> enrollments.create(new StudentEnrollmentRequest(
                        newcomer.id(), programme.id(), year.id(), 3,
                        LocalDate.of(2026, 1, 2), null, schoolClass.id())));
        assertEquals("Study year exceeds programme duration", tooHigh.getMessage());

        // One enrolment per student and academic year.
        ConflictException duplicate = assertThrows(ConflictException.class,
                () -> enrollments.create(new StudentEnrollmentRequest(
                        repeater.id(), programme.id(), year.id(), 2,
                        LocalDate.of(2026, 1, 2), null, schoolClass.id())));
        assertEquals("Student already has an active enrollment", duplicate.getMessage());

        MockMvc mvc = mvc();
        mvc.perform(adminGet("/api/student-enrollments")
                        .param("programmeId", programme.id().toString())
                        .param("sort", "studyYear,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].fields.studyYear").value(2))
                .andExpect(jsonPath("$.content[1].fields.studyYear").value(1));
        mvc.perform(adminPost("/api/student-enrollments")
                        .contentType("application/json")
                        .content("{\"studentId\":" + repeater.id()
                                + ",\"programmeId\":" + programme.id()
                                + ",\"academicYearId\":" + year.id()
                                + ",\"enrollmentDate\":\"2026-01-02\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message.studyYear").exists());
        mvc.perform(adminPost("/api/student-enrollments")
                        .contentType("application/json")
                        .content("{\"studentId\":" + repeater.id()
                                + ",\"programmeId\":" + programme.id()
                                + ",\"academicYearId\":" + year.id()
                                + ",\"studyYear\":0,\"enrollmentDate\":\"2026-01-02\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message.studyYear").exists());
    }

    /** A second student of the same school, for the representative rule below. */
    private ResourceResponse studentIn(ResourceResponse school, String username, String firstName) {
        ResourceResponse user = users.create(
                new UserRequest(username, "password1", roleId(RoleEnum.STUDENT)));
        return students.create(new StudentRequest(
                firstName, "Representative", username + "@example.com", null, null,
                school.id(), user.id()));
    }

    /** A programme-neutral class accepts both programmes, but still has one representative per term. */
    @Test
    void allowsMixedProgrammesAndOneClassRepresentativePerTerm() {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Representative School", null, null, null, StatusEnum.ACTIVE));
        ResourceResponse programme =
                programmes.create(new ProgrammeRequest("REP", "Programme REP", 3));
        ResourceResponse otherProgramme =
                programmes.create(new ProgrammeRequest("REP2", "Programme REP 2", 3));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2026-REP", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse term = terms.create(new TermRequest(
                "Term REP", 1, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 4, 30), year.id()));
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Class REP 1", school.id()));
        assertFalse(schoolClass.fields().containsKey("programme"));
        ResourceResponse firstStudent = studentIn(school, "rep_first", "First");
        ResourceResponse secondStudent = studentIn(school, "rep_second", "Second");

        ResourceResponse firstEnrollment = enrollments.create(new StudentEnrollmentRequest(
                firstStudent.id(), programme.id(), year.id(), 1, LocalDate.of(2026, 1, 2), null,
                schoolClass.id()));
        ResourceResponse secondEnrollment = enrollments.create(new StudentEnrollmentRequest(
                secondStudent.id(), otherProgramme.id(), year.id(), 1, LocalDate.of(2026, 1, 2), null,
                schoolClass.id()));
        ResourceResponse representative = placements.create(new StudentClassPlacementRequest(
                firstEnrollment.id(), term.id(), schoolClass.id(), true));
        ConflictException taken = assertThrows(ConflictException.class, () -> placements.create(
                new StudentClassPlacementRequest(
                        secondEnrollment.id(), term.id(), schoolClass.id(), true)));
        assertEquals("This class already has a representative for this term",
                taken.getMessage());

        // Clearing the flag frees the class again, so the duty can be handed over.
        placements.update(representative.id(), new StudentClassPlacementRequest(
                firstEnrollment.id(), term.id(), schoolClass.id(), false));
        ResourceResponse second = placements.create(new StudentClassPlacementRequest(
                secondEnrollment.id(), term.id(), schoolClass.id(), true));
        assertEquals(Boolean.TRUE, second.fields().get("classRepresentative"));
    }

    @Test
    void filtersAndSortsClassCoursesByClassCourseAndStaff() throws Exception {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Offering School", null, null, null, StatusEnum.ACTIVE));
        Long role = roleId(RoleEnum.LECTURER);
        ResourceResponse firstUser =
                users.create(new UserRequest("offering_a", "password1", role));
        ResourceResponse secondUser =
                users.create(new UserRequest("offering_b", "password1", role));
        ResourceResponse programme =
                programmes.create(new ProgrammeRequest("OFF", "Programme OFF", 3));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2026-OFF", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse term = terms.create(new TermRequest(
                "Term OFF", 1, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 4, 30), year.id()));
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Class OFF", school.id()));
        ResourceResponse lecturerA = staff.create(new StaffRequest(
                "Grace", "Hopper", 'F', "grace@example.com", null,
                StaffType.LECTURER, firstUser.id(), school.id()));
        ResourceResponse lecturerB = staff.create(new StaffRequest(
                "Alan", "Turing", 'M', "alan@example.com", null,
                StaffType.LECTURER, secondUser.id(), school.id()));
        ResourceResponse zoology = courses.create(new CourseRequest("ZOO", "Zoology"));
        ResourceResponse algebra = courses.create(new CourseRequest("ALG", "Algebra"));
        ResourceResponse algebraOffering = classCourses.create(
                new ClassCourseRequest(schoolClass.id(), term.id(), algebra.id(), lecturerB.id()));
        classCourses.create(new ClassCourseRequest(schoolClass.id(), term.id(), zoology.id(), lecturerA.id()));
        // D24: one offering per class and course - the same course twice is a 409.
        ConflictException duplicateOffering = assertThrows(ConflictException.class,
                () -> classCourses.create(
                        new ClassCourseRequest(schoolClass.id(), term.id(), algebra.id(), lecturerA.id())));
        assertEquals("Course already assigned to class for this term", duplicateOffering.getMessage());

        MockMvc mvc = mvc();
        mvc.perform(adminGet("/api/class-courses")
                        .param("schoolClassId", schoolClass.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(adminGet("/api/class-courses")
                        .param("courseId", algebra.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(algebraOffering.id()));
        mvc.perform(adminGet("/api/class-courses")
                        .param("lecturerId", lecturerA.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].fields.lecturer.label")
                        .value("Grace Hopper"));
        mvc.perform(adminGet("/api/class-courses")
                        .param("schoolClassId", schoolClass.id().toString())
                        .param("sort", "course.name,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].fields.course.label").value("Algebra"))
                .andExpect(jsonPath("$.content[1].fields.course.label").value("Zoology"));
        mvc.perform(adminGet("/api/class-courses")
                        .param("schoolClassId", schoolClass.id().toString())
                        .param("sort", "schoolClass.name,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].fields.schoolClass.label")
                        .value("Class OFF"));
        mvc.perform(adminGet("/api/class-courses").param("sort", "lecturer,asc"))
                .andExpect(status().isBadRequest());
    }

    /** D20: the campus is one staff table, and only the teaching rows may be given a class course. */
    @Test
    void typesStaffAndOnlyALecturerMayTeach() throws Exception {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Staff Type School", null, null, null, StatusEnum.ACTIVE));
        Long role = roleId(RoleEnum.LECTURER);
        ResourceResponse lecturerUser =
                users.create(new UserRequest("typed_lecturer", "password1", role));
        ResourceResponse officeUser =
                users.create(new UserRequest("typed_office", "password1", role));
        ResourceResponse lecturer = staff.create(new StaffRequest(
                "Kathleen", "Booth", 'F', "kathleen.typed@example.com", null,
                StaffType.LECTURER, lecturerUser.id(), school.id()));
        ResourceResponse registrar = staff.create(new StaffRequest(
                "Grace", "Murray", 'F', "grace.typed@example.com", null,
                StaffType.ADMINISTRATOR, officeUser.id(), school.id()));
        assertEquals(StaffType.LECTURER, lecturer.fields().get("type"));
        assertEquals("staff", lecturer.resource());

        MockMvc mvc = mvc();
        mvc.perform(adminGet("/api/staff").param("schoolId", school.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(adminGet("/api/staff")
                        .param("schoolId", school.id().toString())
                        .param("staffType", "administrator"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(registrar.id()));
        mvc.perform(adminGet("/api/staff").param("staffType", "TEACHER"))
                .andExpect(status().isBadRequest());
        mvc.perform(adminGet("/api/staff").param("sort", "type,asc"))
                .andExpect(status().isOk());

        ResourceResponse programme =
                programmes.create(new ProgrammeRequest("TYP", "Programme TYP", 3));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2026-TYP", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse term = terms.create(new TermRequest(
                "Term TYP", 1, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 4, 30), year.id()));
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Class TYP", school.id()));
        ResourceResponse course = courses.create(new CourseRequest("TYP1", "Course TYP 1"));
        BusinessValidationException refused = assertThrows(
                BusinessValidationException.class,
                () -> classCourses.create(new ClassCourseRequest(
                        schoolClass.id(), term.id(), course.id(), registrar.id())));
        assertEquals("Class course lecturer must be a LECTURER", refused.getMessage());
        assertNotNull(classCourses.create(new ClassCourseRequest(
                schoolClass.id(), term.id(), course.id(), lecturer.id())).id());
    }

    @Test
    void filtersAttendanceSessionsByTermAndClassCourse() throws Exception {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Session Filter School", null, null, null, StatusEnum.ACTIVE));
        Long role = roleId(RoleEnum.LECTURER);
        ResourceResponse lecturerUser =
                users.create(new UserRequest("session_lecturer", "password1", role));
        ResourceResponse programme =
                programmes.create(new ProgrammeRequest("SEF", "Programme SEF", 3));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2026-SEF", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Class SEF", school.id()));
        ResourceResponse lecturer = staff.create(new StaffRequest(
                "Ada", "Byron", 'F', "ada.session@example.com", null,
                StaffType.LECTURER, lecturerUser.id(), school.id()));
        ResourceResponse firstCourse = courses.create(new CourseRequest("SEF1", "Course SEF 1"));
        ResourceResponse secondCourse = courses.create(new CourseRequest("SEF2", "Course SEF 2"));
        ResourceResponse firstTerm = terms.create(new TermRequest(
                "Term 1", 1, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 4, 30), year.id()));
        ResourceResponse secondTerm = terms.create(new TermRequest(
                "Term 2", 2, LocalDate.of(2026, 5, 1), LocalDate.of(2026, 8, 31), year.id()));
        ResourceResponse firstOffering = classCourses.create(
                new ClassCourseRequest(schoolClass.id(), firstTerm.id(), firstCourse.id(), lecturer.id()));
        ResourceResponse secondOffering = classCourses.create(
                new ClassCourseRequest(schoolClass.id(), firstTerm.id(), secondCourse.id(), lecturer.id()));
        ResourceResponse thirdOffering = classCourses.create(
                new ClassCourseRequest(schoolClass.id(), secondTerm.id(), firstCourse.id(), lecturer.id()));
        ResourceResponse firstSession = sessions.create(new AttendanceSessionRequest(
                firstOffering.id(), LocalDate.of(2026, 2, 1)));
        ResourceResponse secondSession = sessions.create(new AttendanceSessionRequest(
                secondOffering.id(), LocalDate.of(2026, 2, 2)));
        ResourceResponse thirdSession = sessions.create(new AttendanceSessionRequest(
                thirdOffering.id(), LocalDate.of(2026, 6, 1)));

        MockMvc mvc = mvc();
        mvc.perform(adminGet("/api/attendance-sessions")
                        .param("termId", firstTerm.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(adminGet("/api/attendance-sessions")
                        .param("termId", firstTerm.id().toString())
                        .param("classCourseId", firstOffering.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(firstSession.id()));
        mvc.perform(adminGet("/api/attendance-sessions")
                        .param("classCourseId", secondOffering.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(secondSession.id()));
        mvc.perform(adminGet("/api/attendance-sessions")
                        .param("schoolId", school.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3));
        mvc.perform(adminGet("/api/attendance-sessions")
                        .param("sort", "sessionDate,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(thirdSession.id()))
                .andExpect(jsonPath("$.content[1].id").value(secondSession.id()));
        mvc.perform(adminGet("/api/attendance-sessions").param("sort", "term.name,asc"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void filtersAttendanceRecordsBySessionAndStatus() throws Exception {
        ResourceResponse school = schools.create(new SchoolRequest(
                "Record Filter School", null, null, null, StatusEnum.ACTIVE));
        Long role = roleId(RoleEnum.STUDENT);
        ResourceResponse firstUser =
                users.create(new UserRequest("record_present", "password1", role));
        ResourceResponse secondUser =
                users.create(new UserRequest("record_absent", "password1", role));
        ResourceResponse lecturerUser =
                users.create(new UserRequest("record_lecturer", "password1", role));
        ResourceResponse presentStudent = students.create(new StudentRequest(
                "Present", "Pupil", "present.record@example.com", null, null,
                school.id(), firstUser.id()));
        ResourceResponse absentStudent = students.create(new StudentRequest(
                "Absent", "Pupil", "absent.record@example.com", null, null,
                school.id(), secondUser.id()));
        ResourceResponse programme =
                programmes.create(new ProgrammeRequest("REC", "Programme REC", 3));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2026-REC", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        ResourceResponse schoolClass = classes.create(new SchoolClassRequest("Class REC", school.id()));
        ResourceResponse lecturer = staff.create(new StaffRequest(
                "Alan", "Kay", 'M', "alan.record@example.com", null,
                StaffType.LECTURER, lecturerUser.id(), school.id()));
        ResourceResponse course = courses.create(new CourseRequest("REC1", "Course REC 1"));
        ResourceResponse term = terms.create(new TermRequest(
                "Term 1", 1, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 4, 30), year.id()));
        ResourceResponse offering = classCourses.create(
                new ClassCourseRequest(schoolClass.id(), term.id(), course.id(), lecturer.id()));
        ResourceResponse session = sessions.create(new AttendanceSessionRequest(
                offering.id(), LocalDate.of(2026, 2, 1)));
        ResourceResponse presentEnrollment = enrollments.create(new StudentEnrollmentRequest(
                presentStudent.id(), programme.id(), year.id(), 1, LocalDate.of(2026, 1, 2), null,
                schoolClass.id()));
        ResourceResponse absentEnrollment = enrollments.create(new StudentEnrollmentRequest(
                absentStudent.id(), programme.id(), year.id(), 1, LocalDate.of(2026, 1, 2), null,
                schoolClass.id()));
        placements.create(new StudentClassPlacementRequest(
                presentEnrollment.id(), term.id(), schoolClass.id(), false));
        placements.create(new StudentClassPlacementRequest(
                absentEnrollment.id(), term.id(), schoolClass.id(), false));
        ResourceResponse presentRecord = attendance.create(new AttendanceRecordRequest(
                session.id(), presentStudent.id(), true));
        ResourceResponse absentRecord = attendance.create(new AttendanceRecordRequest(
                session.id(), absentStudent.id(), false));

        MockMvc mvc = mvc();
        mvc.perform(adminGet("/api/attendance-records")
                        .param("attendanceSessionId", session.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(adminGet("/api/attendance-records")
                        .param("attendanceSessionId", session.id().toString())
                        .param("status", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(presentRecord.id()))
                .andExpect(jsonPath("$.content[0].fields.present").value(true))
                .andExpect(jsonPath("$.content[0].fields.attendanceSessionId")
                        .value(session.id()));
        mvc.perform(adminGet("/api/attendance-records")
                        .param("attendanceSessionId", session.id().toString())
                        .param("status", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(absentRecord.id()))
                .andExpect(jsonPath("$.content[0].fields.present").value(false));
        mvc.perform(adminGet("/api/attendance-records")
                        .param("schoolId", school.id().toString())
                        .param("studentId", presentStudent.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(presentRecord.id()));
        mvc.perform(adminGet("/api/attendance-records")
                        .param("attendanceSessionId", session.id().toString())
                        .param("sort", "status,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(adminGet("/api/attendance-records").param("status", "maybe"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Status must be true or false"));
        mvc.perform(adminGet("/api/attendance-records").param("sort", "student.firstName,asc"))
                .andExpect(status().isBadRequest());
    }

    private void assertCrudRoute(String route) {
        assertMapping(route, RequestMethod.GET);
        assertMapping(route, RequestMethod.POST);
        assertMapping(route + "/{id}", RequestMethod.GET);
        assertMapping(route + "/{id}", RequestMethod.PUT);
        assertMapping(route + "/{id}", RequestMethod.DELETE);
    }

    private void assertMapping(String pattern, RequestMethod method) {
        boolean present = mappings.getHandlerMethods().keySet().stream()
                .anyMatch(info -> info.getPatternValues().contains(pattern)
                        && info.getMethodsCondition().getMethods().contains(method));
        assertTrue(present, "Missing " + method + " mapping for " + pattern);
    }

    private InvoiceResponse createInvoice(
            Fixture fixture, Long feeTypeId, String amount, CurrencyEnum currency) {
        return invoices.create(new InvoiceRequest(
                fixture.studentId(), fixture.termId(), currency,
                List.of(new InvoiceItemRequest(feeTypeId, new BigDecimal(amount)))));
    }
}
