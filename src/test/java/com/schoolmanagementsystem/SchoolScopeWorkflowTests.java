package com.schoolmanagementsystem;

import com.jayway.jsonpath.JsonPath;
import com.schoolmanagementsystem.dto.AcademicYearRequest;
import com.schoolmanagementsystem.dto.ProgrammeRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolClassRequest;
import com.schoolmanagementsystem.dto.SchoolRequest;
import com.schoolmanagementsystem.dto.StaffRequest;
import com.schoolmanagementsystem.dto.StudentRequest;
import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.enums.StaffType;
import com.schoolmanagementsystem.enums.StatusEnum;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.service.AcademicYearService;
import com.schoolmanagementsystem.service.ProgrammeService;
import com.schoolmanagementsystem.service.SchoolClassService;
import com.schoolmanagementsystem.service.SchoolService;
import com.schoolmanagementsystem.service.StaffService;
import com.schoolmanagementsystem.service.StudentService;
import com.schoolmanagementsystem.service.UserService;
import java.time.LocalDate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The campus of a school-office write comes from the session, not from the body (D19, the second slice of
 * T1c): a school office writes its own students, staff, classes and accounts without naming a school and is
 * refused ({@code 403}) when it names another, an office above a school still has to name one ({@code 400}
 * when it leaves it out), and an import row naming a foreign school is one {@code FAILED} row instead of a
 * record in someone else's campus.
 *
 * <p>The campus can only be read from a session, so these are real logins through {@code POST
 * /api/auth/login}: a {@code user(...)} post-processor carries authorities but no {@code CurrentUser}, which
 * would test the session-less fallback instead of the rule.
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class SchoolScopeWorkflowTests {
    private static final String PASSWORD = "password1";

    @Autowired MockMvc mvc;
    @Autowired SchoolService schools;
    @Autowired ProgrammeService programmes;
    @Autowired AcademicYearService years;
    @Autowired StudentService students;
    @Autowired StaffService staff;
    @Autowired SchoolClassService classes;
    @Autowired UserService users;
    @Autowired RoleRepository roleRepository;
    @Autowired UserRepository userRepository;
    @Autowired PasswordEncoder passwordEncoder;

    /** The login endpoint writes into the thread's context, which would leak into the next request. */
    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }
    private Long school(String name) {
        return schools.create(new SchoolRequest(name, null, null, null, StatusEnum.ACTIVE)).id();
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

    private MockHttpSession login(String username) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session, "login must open a session");
        // The login request left the principal in the thread's context; the session is the carrier now, so
        // clear the thread before the fixtures of the test are built through the services.
        SecurityContextHolder.clearContext();
        return session;
    }

    /** A real school-office login on the given campus: the session is the only carrier of the school. */
    private MockHttpSession office(String username, Long schoolId) throws Exception {
        users.create(new UserRequest(username, PASSWORD, roleId(RoleEnum.SCHOOL_ADMIN), null, schoolId));
        return login(username);
    }

    /** The system administrator: an office without a campus of its own. */
    private MockHttpSession system(String username) throws Exception {
        users.create(new UserRequest(username, PASSWORD, roleId(RoleEnum.SUPER_ADMIN), null, null));
        return login(username);
    }

    private Long account(String username, RoleEnum role, Long schoolId) {
        return users.create(new UserRequest(username, PASSWORD, roleId(role), null, schoolId)).id();
    }

    private ResultActions postAs(MockHttpSession session, String path, String body) throws Exception {
        return mvc.perform(post(path)
                .session(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private ResultActions putAs(MockHttpSession session, String path, String body) throws Exception {
        return mvc.perform(put(path)
                .session(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private static Long id(MvcResult result) throws Exception {
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.id");
        return id.longValue();
    }
    private static String withSchool(String json, Long schoolId) {
        return schoolId == null
                ? json
                : json.substring(0, json.length() - 1) + ",\"schoolId\":" + schoolId + "}";
    }

    private static String studentBody(String email, Long userId, Long schoolId) {
        return withSchool("{\"firstName\":\"Scope\",\"surname\":\"Student\",\"email\":\"" + email
                + "\",\"userId\":" + userId + "}", schoolId);
    }

    private static String staffBody(String email, Long userId, Long schoolId) {
        return withSchool("{\"firstName\":\"Scope\",\"lastName\":\"Staff\",\"email\":\"" + email
                + "\",\"type\":\"LECTURER\",\"userId\":" + userId + "}", schoolId);
    }

    /** A student body with no `userId`: the API provisions the account itself (D22). */
    private static String personBody(String firstName, String surname, String email, Long schoolId) {
        return withSchool("{\"firstName\":\"" + firstName + "\",\"surname\":\"" + surname + "\",\"email\":\""
                + email + "\"}", schoolId);
    }

    /** A staff body with no `userId`, whatever the `type` (D22). */
    private static String staffPersonBody(
            String firstName, String lastName, String email, String type, Long schoolId) {
        return withSchool("{\"firstName\":\"" + firstName + "\",\"lastName\":\"" + lastName + "\",\"email\":\""
                + email + "\",\"type\":\"" + type + "\"}", schoolId);
    }

    private static String classBody(String name, Long programmeId, Long yearId, Long schoolId) {
        return withSchool("{\"name\":\"" + name + "\",\"programmeId\":" + programmeId
                + ",\"startAcademicYearId\":" + yearId + ",\"endAcademicYearId\":" + yearId + "}", schoolId);
    }

    private static String userBody(String username, Long roleId, Long schoolId, boolean withPassword) {
        return withSchool("{\"username\":\"" + username + "\""
                + (withPassword ? ",\"password\":\"" + PASSWORD + "\"" : "")
                + ",\"roleId\":" + roleId + "}", schoolId);
    }

    private static String row(int rowNumber, String valuesJson) {
        return "{\"rowNumber\":" + rowNumber + ",\"values\":" + valuesJson + "}";
    }

    private static String importBody(boolean dryRun, String... rows) {
        return "{\"dryRun\":" + dryRun + ",\"rows\":[" + String.join(",", rows) + "]}";
    }

    @Test
    void theSchoolOfficeWritesItsOwnCampusWithoutNamingIt() throws Exception {
        Long own = school("Scope Own Campus");
        Long other = school("Scope Other Campus");
        MockHttpSession office = office("scope_office", own);

        Long ownAccount = account("scope_student_account", RoleEnum.STUDENT, own);
        Long otherAccount = account("scope_student_elsewhere", RoleEnum.STUDENT, other);
        Long studentId = id(postAs(office, "/api/students",
                        studentBody("ann.scope@example.com", ownAccount, null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.school.id").value(own.intValue()))
                .andReturn());
        postAs(office, "/api/students",
                studentBody("elvis.scope@example.com", otherAccount, other))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office writes its own students"));
        putAs(office, "/api/students/" + studentId,
                studentBody("ann.scope@example.com", ownAccount, other))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office writes its own students"));
        putAs(office, "/api/students/" + studentId,
                studentBody("ann.scope@example.com", ownAccount, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fields.school.id").value(own.intValue()));
        // A row that already sits in another campus is refused, not re-homed by an edit.
        Long foreignStudent = students.create(new StudentRequest(
                "Foreign", "Student", "foreign.scope@example.com", null, null,
                other, otherAccount)).id();
        putAs(office, "/api/students/" + foreignStudent,
                studentBody("foreign.scope@example.com", otherAccount, null))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office writes its own students"));

        Long ownLecturer = account("scope_lecturer_account", RoleEnum.LECTURER, own);
        Long otherLecturer = account("scope_lecturer_elsewhere", RoleEnum.LECTURER, other);
        postAs(office, "/api/staff", staffBody("leo.scope@example.com", ownLecturer, null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.school.id").value(own.intValue()));
        postAs(office, "/api/staff", staffBody("mia.scope@example.com", otherLecturer, other))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office writes its own staff"));
        Long foreignStaff = staff.create(new StaffRequest(
                "Foreign", "Staff", 'M', "foreign.staff@example.com", null,
                StaffType.LECTURER, otherLecturer, other)).id();
        putAs(office, "/api/staff/" + foreignStaff,
                staffBody("foreign.staff@example.com", otherLecturer, null))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office writes its own staff"));

        ResourceResponse programme =
                programmes.create(new ProgrammeRequest("PSCOPE", "Scope Programme", 3));
        ResourceResponse year = years.create(new AcademicYearRequest(
                "2032-scope", LocalDate.of(2032, 1, 1), LocalDate.of(2032, 12, 31)));
        postAs(office, "/api/school-classes",
                classBody("Scope Class", programme.id(), year.id(), null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.school.id").value(own.intValue()));
        postAs(office, "/api/school-classes",
                classBody("Scope Class Elsewhere", programme.id(), year.id(), other))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office writes its own classes"));
        Long foreignClass = classes.create(new SchoolClassRequest(
                "Foreign Class", other, programme.id(), year.id(), year.id())).id();
        putAs(office, "/api/school-classes/" + foreignClass,
                classBody("Foreign Class", programme.id(), year.id(), null))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office writes its own classes"));
    }
    @Test
    void anOfficeAboveASchoolStillNamesTheCampusAndMustNameOne() throws Exception {
        Long campus = school("Scope System Campus");
        MockHttpSession system = system("scope_system");
        Long studentAccount = account("scope_system_student", RoleEnum.STUDENT, campus);

        postAs(system, "/api/students",
                studentBody("unhoused.scope@example.com", studentAccount, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("A student needs a school"));
        postAs(system, "/api/students",
                studentBody("unhoused.scope@example.com", studentAccount, campus))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.school.id").value(campus.intValue()));

        Long lecturerRole = roleId(RoleEnum.LECTURER);
        postAs(system, "/api/users", userBody("scope_orphan_lecturer", lecturerRole, null, true))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("A school account needs a school"));
        postAs(system, "/api/users", userBody("scope_scoped_lecturer", lecturerRole, campus, true))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.school.id").value(campus.intValue()));
    }

    @Test
    void aSchoolOfficeProvisionsOnlyItsOwnCampus() throws Exception {
        Long own = school("Scope Provision Campus");
        Long other = school("Scope Provision Elsewhere");
        MockHttpSession office = office("scope_provision_office", own);
        Long lecturerRole = roleId(RoleEnum.LECTURER);

        Long created = id(postAs(office, "/api/users",
                        userBody("scope_own_lecturer", lecturerRole, null, true))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.school.id").value(own.intValue()))
                .andReturn());
        postAs(office, "/api/users", userBody("scope_foreign_lecturer", lecturerRole, other, true))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office provisions its own school"));

        Long foreign = account("scope_existing_foreign", RoleEnum.LECTURER, other);
        putAs(office, "/api/users/" + foreign,
                userBody("scope_existing_foreign", lecturerRole, null, false))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office provisions its own school"));
        putAs(office, "/api/users/" + created,
                userBody("scope_own_lecturer", lecturerRole, null, false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fields.school.id").value(own.intValue()));
    }

    @Test
    void aSchoolOfficeImportsOnlyIntoItsOwnCampus() throws Exception {
        Long own = school("Scope Import Campus");
        school("Scope Import Elsewhere");
        MockHttpSession office = office("scope_import_office", own);
        String ownRow = row(2, "{\"firstName\":\"Ivy\",\"surname\":\"Own\","
                + "\"email\":\"ivy.own@example.com\",\"schoolName\":\"Scope Import Campus\","
                + "\"username\":\"scope_import_own\",\"password\":\"" + PASSWORD + "\"}");
        String foreignRow = row(3, "{\"firstName\":\"Owen\",\"surname\":\"Other\","
                + "\"email\":\"owen.other@example.com\",\"schoolName\":\"Scope Import Elsewhere\","
                + "\"username\":\"scope_import_other\",\"password\":\"" + PASSWORD + "\"}");

        postAs(office, "/api/imports/students", importBody(false, ownRow, foreignRow))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(1))
                .andExpect(jsonPath("$.failed").value(1))
                .andExpect(jsonPath("$.rows[0].status").value("CREATED"))
                .andExpect(jsonPath("$.rows[1].status").value("FAILED"))
                .andExpect(jsonPath("$.rows[1].message").value("A school office imports its own school"));

        // The kept row's account sits on the office's campus; the refused row left neither account nor
        // profile behind - its account was written in the row's own transaction and rolled back with it.
        assertEquals(own, userRepository.findByUsernameIgnoreCase("scope_import_own")
                .orElseThrow()
                .getSchool()
                .getId());
        assertTrue(userRepository.findByUsernameIgnoreCase("scope_import_other").isEmpty());
    }

    /**
     * D22: a student or staff record created over the API provisions its own login - the first letter of
     * the first name plus the surname, the shared initial password BCrypt-hashed, the role fixed per
     * resource and the campus of the profile. A second person with the same names gets a suffixed
     * username instead of a `409`, an edit that names no account keeps the one it has, and a refused
     * write provisions nothing at all.
     */
    @Test
    void aPersonRecordProvisionsItsOwnAccount() throws Exception {
        Long own = school("Scope Account Campus");
        Long other = school("Scope Account Elsewhere");
        MockHttpSession office = office("scope_account_office", own);

        MvcResult created = postAs(office, "/api/students",
                        personBody("Jono", "Smithson", "jono.smithson@example.com", null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.user.label").value("jsmithson"))
                .andExpect(jsonPath("$.fields.user.password").doesNotExist())
                .andReturn();
        assertFalse(created.getResponse().getContentAsString().contains(UserService.INITIAL_PERSON_PASSWORD));
        Long studentId = id(created);
        User account = userRepository.findByUsernameIgnoreCase("jsmithson").orElseThrow();
        assertEquals("STUDENT", account.getRole().getName());
        assertEquals(own, account.getSchool().getId());
        assertFalse(UserService.INITIAL_PERSON_PASSWORD.equals(account.getPassword()));
        assertTrue(passwordEncoder.matches(UserService.INITIAL_PERSON_PASSWORD, account.getPassword()));
        Long accountId = account.getId();

        postAs(office, "/api/students",
                        personBody("Jono", "Smithson", "jono.smithson2@example.com", null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.user.label").value("jsmithson2"));

        putAs(office, "/api/students/" + studentId,
                        personBody("Jono", "Smithson", "jono.smithson@example.com", null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fields.user.id").value(accountId.intValue()));

        MvcResult staffCreated = postAs(office, "/api/staff",
                        staffPersonBody("Kwanele", "Ndlovu", "kwanele.ndlovu@example.com", "ACCOUNTANT", null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.user.label").value("kndlovu"))
                .andReturn();
        User lecturer = userRepository.findByUsernameIgnoreCase("kndlovu").orElseThrow();
        assertEquals("LECTURER", lecturer.getRole().getName());
        assertEquals(own, lecturer.getSchool().getId());
        putAs(office, "/api/staff/" + id(staffCreated),
                        staffPersonBody("Kwanele", "Ndlovu", "kwanele.ndlovu@example.com", "ACCOUNTANT", null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fields.user.id").value(lecturer.getId().intValue()));

        // A refused write provisions nothing: the foreign-campus create is a 403 and its username is free,
        // and an office above a school that names no campus is a 400 with no account behind it either.
        postAs(office, "/api/students",
                        personBody("Fenwick", "Foreigner", "fenwick.foreigner@example.com", other))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("A school office writes its own students"));
        assertTrue(userRepository.findByUsernameIgnoreCase("fforeigner").isEmpty());
        MockHttpSession system = system("scope_account_system");
        postAs(system, "/api/students",
                        personBody("Una", "Unhoused", "una.unhoused@example.com", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("A student needs a school"));
        assertTrue(userRepository.findByUsernameIgnoreCase("uunhoused").isEmpty());
        postAs(system, "/api/students",
                        personBody("Una", "Unhoused", "una.unhoused@example.com", own))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.user.label").value("uunhoused"));
    }
}



