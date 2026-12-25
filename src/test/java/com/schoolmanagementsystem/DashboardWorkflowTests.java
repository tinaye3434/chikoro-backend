package com.schoolmanagementsystem;

import com.schoolmanagementsystem.dto.*;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.enums.StatusEnum;
import com.schoolmanagementsystem.security.CurrentUser;
import com.schoolmanagementsystem.service.*;
import com.schoolmanagementsystem.enums.CurrencyEnum;
import com.schoolmanagementsystem.enums.StaffType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class DashboardWorkflowTests {
    @Autowired MockMvc mvc;
    @Autowired RoleService roles;
    @Autowired ZoneService zones;
    @Autowired SchoolService schools;
    @Autowired UserService users;
    @Autowired StudentService students;
    @Autowired StaffService staff;
    @Autowired AcademicYearService years;
    @Autowired TermService terms;
    @Autowired ProgrammeService programmes;
    @Autowired CourseService courses;
    @Autowired SchoolClassService classes;
    @Autowired StudentEnrollmentService enrollments;
    @Autowired ClassCourseService offerings;
    @Autowired AttendanceSessionService sessions;
    @Autowired AttendanceRecordService records;
    @Autowired InvoiceService invoices;
    @Autowired FeeTypeService fees;

    private Long roleId(RoleEnum role) {
        return roles.list(org.springframework.data.domain.PageRequest.of(0, 20), null).getContent()
                .stream().filter(row -> role.name().equals(row.fields().get("name")))
                .map(ResourceResponse::id).findFirst().orElseGet(() -> {
                    var entity = new Role();
                    entity.setName(role.name());
                    return roles.create(new RoleRequest(role.name())).id();
                });
    }

    private ResourceResponse createAccount(String name, RoleEnum role, Long zoneId, Long schoolId) {
        return users.create(new UserRequest(name, "password1", roleId(role), zoneId, schoolId));
    }

    private CurrentUser principal(Long id, RoleEnum role, Long zoneId, String zoneName,
            Long schoolId, String schoolName, Long studentId, Long staffId) {
        return new CurrentUser(id, "dashboard_" + role.name().toLowerCase(), null, role, zoneId,
                zoneName, schoolId, schoolName, studentId, staffId, List.of());
    }

    @Test
    void anonymousDashboardRequestRequiresASession() throws Exception {
        mvc.perform(get("/api/dashboard")).andExpect(status().isUnauthorized());
    }

    @Test
    void returnsDashboardForEveryRoleWithTheMatchingRoleAndScope() throws Exception {
        var zone = zones.create(new ZoneRequest("Dashboard Zone", null, null, null, StatusEnum.ACTIVE));
        var school = schools.create(new SchoolRequest("Dashboard Campus", null, null, null,
                StatusEnum.ACTIVE, zone.id()));
        var studentAccount = createAccount("dashboard_student", RoleEnum.STUDENT, null, school.id());
        var student = students.create(new StudentRequest("Dashboard", "Student", "dash_student@example.test",
                null, null, school.id(), studentAccount.id()));
        var repAccount = createAccount("dashboard_rep", RoleEnum.CLASS_REP, null, school.id());
        var repStudent = students.create(new StudentRequest("Dashboard", "Rep", "dash_rep@example.test",
                null, null, school.id(), repAccount.id()));
        var lecturerAccount = createAccount("dash_lecturer", RoleEnum.LECTURER, null, school.id());
        var lecturer = staff.create(new StaffRequest("Dash", "Lecturer", 'M', "dash_lecturer@example.test",
                null, com.schoolmanagementsystem.enums.StaffType.LECTURER, lecturerAccount.id(), school.id()));

        assertRole(RoleEnum.SUPER_ADMIN, null, "All campuses", null, null, null, null);
        assertRole(RoleEnum.NATIONAL_ADMIN, null, "National office", null, null, null, null);
        assertRole(RoleEnum.ZONAL_ADMIN, zone.id(), "Dashboard Zone", null, null, null, null);
        assertRole(RoleEnum.SCHOOL_ADMIN, null, "Dashboard Campus", school.id(), school.fields().get("name").toString(), null, null);
        assertRole(lecturerAccount, RoleEnum.LECTURER, null, "Dashboard Campus", school.id(),
                school.fields().get("name").toString(), null, lecturer.id());
        assertRole(studentAccount, RoleEnum.STUDENT, null, "Dashboard Campus", school.id(),
                school.fields().get("name").toString(), student.id(), null);
        assertRole(repAccount, RoleEnum.CLASS_REP, null, "No class assigned", school.id(),
                school.fields().get("name").toString(), repStudent.id(), null);
    }

    private void assertRole(RoleEnum role, Long zoneId, String scope, Long schoolId, String schoolName,
            Long studentId, Long staffId) throws Exception {
        var account = createAccount("dashboard_" + role.name().toLowerCase(), role, zoneId, schoolId);
        assertRole(account, role, zoneId, scope, schoolId, schoolName, studentId, staffId);
    }

    private void assertRole(ResourceResponse account, RoleEnum role, Long zoneId, String scope, Long schoolId,
            String schoolName, Long studentId, Long staffId) throws Exception {
        mvc.perform(get("/api/dashboard").with(user(principal(account.id(), role, zoneId,
                        zoneId == null ? null : "Dashboard Zone", schoolId, schoolName, studentId, staffId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value(role.name()))
                .andExpect(jsonPath("$.scope").value(scope))
                .andExpect(jsonPath("$.term").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.metrics").isArray())
                .andExpect(jsonPath("$.metrics[*].label", containsInAnyOrder(metricLabels(role))))
                .andExpect(jsonPath("$.sections").isArray());
    }

    private String[] metricLabels(RoleEnum role) {
        return switch (role) {
            case SUPER_ADMIN -> new String[] {"Zones", "Campuses", "Active accounts"};
            case NATIONAL_ADMIN -> new String[] {"Zones", "Campuses", "Active students"};
            case ZONAL_ADMIN -> new String[] {"Campuses", "Active students"};
            case SCHOOL_ADMIN -> new String[] {"Active students", "Classes", "Progression reviews", "Outstanding fees"};
            case LECTURER -> new String[] {};
            case CLASS_REP -> new String[] {};
            case STUDENT -> new String[] {"Outstanding fees"};
        };
    }

    @Test
    void schoolDashboardCountsOnlyItsOwnCampusAndShowsAnEmptyTermState() throws Exception {
        var zoneA = zones.create(new ZoneRequest("Scope Zone A", null, null, null, StatusEnum.ACTIVE));
        var zoneB = zones.create(new ZoneRequest("Scope Zone B", null, null, null, StatusEnum.ACTIVE));
        var schoolA = schools.create(new SchoolRequest("Scope Campus A", null, null, null,
                StatusEnum.ACTIVE, zoneA.id()));
        var schoolB = schools.create(new SchoolRequest("Scope Campus B", null, null, null,
                StatusEnum.ACTIVE, zoneB.id()));
        students.create(new StudentRequest("Local", "Student", "local_dashboard@example.test",
                null, null, schoolA.id(), null));
        students.create(new StudentRequest("Foreign", "Student", "foreign_dashboard@example.test",
                null, null, schoolB.id(), null));
        var account = createAccount("dashboard_scope_school", RoleEnum.SCHOOL_ADMIN, null, schoolA.id());
        mvc.perform(get("/api/dashboard").with(user(principal(account.id(), RoleEnum.SCHOOL_ADMIN,
                        null, null, schoolA.id(), "Scope Campus A", null, null))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("Scope Campus A"))
                .andExpect(jsonPath("$.term").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.metrics[?(@.label == 'Active students')].value", hasItem("1")))
                .andExpect(jsonPath("$.sections[*].rows[*].label", not(hasItem("Foreign Student"))));

        var zonalAccount = createAccount("dashboard_scope_zone", RoleEnum.ZONAL_ADMIN, zoneA.id(), null);
        mvc.perform(get("/api/dashboard").with(user(principal(zonalAccount.id(), RoleEnum.ZONAL_ADMIN,
                        zoneA.id(), "Scope Zone A", null, null, null, null))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("Scope Zone A"))
                .andExpect(jsonPath("$.metrics[?(@.label == 'Campuses')].value", hasItem("1")))
                .andExpect(jsonPath("$.sections[*].rows[*].label", not(hasItem("Scope Campus B"))))
                .andExpect(jsonPath("$.sections[*].rows[*].detail", not(hasItem("Foreign Student"))));
    }

    @Test
    @Transactional
    void registersUseSessionDateAndStudentBalancesKeepTheirOwnCurrencies() throws Exception {
        LocalDate today = LocalDate.now();
        LocalDate begins = today.minusDays(30);
        var campus = schools.create(new SchoolRequest("Register Dashboard Campus", null, null, null,
                StatusEnum.ACTIVE));
        var year = years.create(new AcademicYearRequest("Dashboard register year", begins, today.plusDays(90)));
        var term = terms.create(new TermRequest("Dashboard current term", 1, begins, today.plusDays(30), year.id()));
        var programme = programmes.create(new ProgrammeRequest("DASHREG", "Register programme", 2));
        var firstClass = classes.create(new SchoolClassRequest("Register Class A", campus.id()));
        var secondClass = classes.create(new SchoolClassRequest("Register Class B", campus.id()));

        var repAccount = createAccount("register_rep", RoleEnum.CLASS_REP, null, campus.id());
        var rep = students.create(new StudentRequest("Register", "Representative", "reg_rep@example.test",
                null, null, campus.id(), repAccount.id()));
        var studentAccount = createAccount("register_student", RoleEnum.STUDENT, null, campus.id());
        var student = students.create(new StudentRequest("Register", "Transfer", "reg_transfer@example.test",
                null, null, campus.id(), studentAccount.id()));
        var repEnrollment = enrollments.create(new StudentEnrollmentRequest(rep.id(), programme.id(), year.id(),
                1, begins, null, firstClass.id()));
        var transferEnrollment = enrollments.create(new StudentEnrollmentRequest(student.id(), programme.id(),
                year.id(), 1, begins, null, firstClass.id()));
        enrollments.representative(repEnrollment.id(), true);
        enrollments.transfer(transferEnrollment.id(), secondClass.id(), today.minusDays(1));

        var lecturerAccount = createAccount("register_lecturer", RoleEnum.LECTURER, null, campus.id());
        var lecturer = staff.create(new StaffRequest("Register", "Teacher", 'M', "reg_lecturer@example.test",
                null, StaffType.LECTURER, lecturerAccount.id(), campus.id()));
        var otherAccount = createAccount("register_other_lecturer", RoleEnum.LECTURER, null, campus.id());
        var other = staff.create(new StaffRequest("Other", "Teacher", 'M', "reg_other@example.test",
                null, StaffType.LECTURER, otherAccount.id(), campus.id()));
        var course = courses.create(new CourseRequest("DASHCOURSE", "Dashboard course"));
        var firstOffering = offerings.create(new ClassCourseRequest(firstClass.id(), term.id(), course.id(), lecturer.id()));
        var secondOffering = offerings.create(new ClassCourseRequest(secondClass.id(), term.id(), course.id(), other.id()));
        var oldSession = sessions.create(new AttendanceSessionRequest(firstOffering.id(), today.minusDays(2)));
        var newSession = sessions.create(new AttendanceSessionRequest(firstOffering.id(), today));
        var otherSession = sessions.create(new AttendanceSessionRequest(secondOffering.id(), today));
        records.create(new AttendanceRecordRequest(oldSession.id(), rep.id(), true));
        records.create(new AttendanceRecordRequest(newSession.id(), rep.id(), true));

        mvc.perform(get("/api/dashboard").with(user(principal(lecturerAccount.id(), RoleEnum.LECTURER,
                        null, null, campus.id(), null, null, lecturer.id()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.term.id").value(term.id().intValue()))
                .andExpect(jsonPath("$.metrics[?(@.label == 'Current offerings')].value", hasItem("1")))
                .andExpect(jsonPath("$.sections[?(@.title == 'Registers to complete')].rows[*].attendanceSessionId",
                        containsInAnyOrder(oldSession.id().intValue())));
        mvc.perform(get("/api/dashboard").with(user(principal(repAccount.id(), RoleEnum.CLASS_REP,
                        null, null, campus.id(), null, rep.id(), null))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sections[?(@.title == 'Registers to complete')].rows[*].attendanceSessionId",
                        containsInAnyOrder(oldSession.id().intValue())))
                .andExpect(jsonPath("$.sections[*].rows[*].attendanceSessionId", not(hasItem(otherSession.id().intValue()))));

        var fee = fees.create(new FeeTypeRequest("DASHFEE", "Dashboard fee"));
        invoices.create(new InvoiceRequest(student.id(), term.id(), CurrencyEnum.USD,
                List.of(new InvoiceItemRequest(fee.id(), new BigDecimal("20.00")))));
        invoices.create(new InvoiceRequest(student.id(), term.id(), CurrencyEnum.ZWG,
                List.of(new InvoiceItemRequest(fee.id(), new BigDecimal("30.00")))));
        invoices.create(new InvoiceRequest(rep.id(), term.id(), CurrencyEnum.USD,
                List.of(new InvoiceItemRequest(fee.id(), new BigDecimal("1000.00")))));
        mvc.perform(get("/api/dashboard").param("studentId", rep.id().toString())
                        .with(user(principal(studentAccount.id(), RoleEnum.STUDENT,
                                null, null, campus.id(), null, rep.id(), null))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.metrics[?(@.label == 'Current class')].value", hasItem("Register Class B")))
                .andExpect(jsonPath("$.metrics[?(@.label == 'Outstanding fees · USD')].value", hasItem("20.00")))
                .andExpect(jsonPath("$.metrics[?(@.label == 'Outstanding fees · ZWG')].value", hasItem("30.00")));
    }
}
