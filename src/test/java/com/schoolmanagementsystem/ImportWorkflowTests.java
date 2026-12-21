package com.schoolmanagementsystem;

import com.jayway.jsonpath.JsonPath;
import com.schoolmanagementsystem.dto.CourseRequest;
import com.schoolmanagementsystem.dto.SchoolRequest;
import com.schoolmanagementsystem.dto.StudentRequest;
import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.entity.Staff;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.enums.StaffType;
import com.schoolmanagementsystem.enums.StatusEnum;
import com.schoolmanagementsystem.repository.CourseRepository;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.StaffRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.service.CourseService;
import com.schoolmanagementsystem.service.ImportService;
import com.schoolmanagementsystem.service.SchoolService;
import com.schoolmanagementsystem.service.StudentService;
import com.schoolmanagementsystem.service.UserService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Bulk import as {@code specs/10-api-contract.md} §8 describes it: the catalog matches the rows the
 * server accepts, a dry run changes nothing but reports the same verdicts, one bad row never sinks the
 * good ones, and a student row's account is created - or, with the row, rolled back - atomically.
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class ImportWorkflowTests {
    private static final String PASSWORD = "password1";
    private static final RequestPostProcessor ADMIN = user("import_admin").roles("NATIONAL_ADMIN", "ZONAL_ADMIN", "SCHOOL_ADMIN");
    private static final RequestPostProcessor LECTURER = user("import_lecturer").roles("LECTURER");

    @Autowired MockMvc mvc;
    @Autowired SchoolService schools;
    @Autowired CourseService courses;
    @Autowired StudentService students;
    @Autowired UserService users;
    @Autowired SchoolRepository schoolRepository;
    @Autowired CourseRepository courseRepository;
    @Autowired StudentRepository studentRepository;
    @Autowired StaffRepository staffRepository;
    @Autowired UserRepository userRepository;
    @Autowired RoleRepository roleRepository;

    /** The login endpoint writes into the thread's context, which would leak into the next request. */
    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private static String row(int rowNumber, String valuesJson) {
        return "{\"rowNumber\":" + rowNumber + ",\"values\":" + valuesJson + "}";
    }

    private static String body(boolean dryRun, String... rows) {
        return "{\"dryRun\":" + dryRun + ",\"rows\":[" + String.join(",", rows) + "]}";
    }

    private ResultActions imports(String resource, String body) throws Exception {
        return mvc.perform(post("/api/imports/" + resource)
                .with(ADMIN)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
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

    @Test
    void theCatalogListsEveryResourceInTheOrderTheFilesMustBeImported() throws Exception {
        mvc.perform(get("/api/imports").with(LECTURER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resources.length()").value(5))
                .andExpect(jsonPath("$.resources[0].resource").value("schools"))
                .andExpect(jsonPath("$.resources[1].resource").value("programmes"))
                .andExpect(jsonPath("$.resources[2].resource").value("courses"))
                .andExpect(jsonPath("$.resources[3].resource").value("students"))
                .andExpect(jsonPath("$.resources[4].resource").value("staff"))
                // A blank school status is a default, not an omission; a student row must carry credentials.
                .andExpect(jsonPath("$.resources[0].columns[4].name").value("status"))
                .andExpect(jsonPath("$.resources[0].columns[4].defaultValue").value("ACTIVE"))
                .andExpect(jsonPath("$.resources[3].columns[7].name").value("password"))
                .andExpect(jsonPath("$.resources[3].columns[7].type").value("PASSWORD"))
                .andExpect(jsonPath("$.resources[3].columns[7].required").value(true));
    }

    @Test
    void aCommitCreatesEveryValidRowAndReportsItsId() throws Exception {
        MvcResult result = imports("schools", body(false,
                        row(2, "{\"name\":\"Hillside Campus\",\"status\":\"\"}"),
                        row(3, "{\"name\":\"Lakeside Campus\",\"email\":\"info@lakeside.example\","
                                + "\"notAColumn\":\"ignored\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resource").value("schools"))
                .andExpect(jsonPath("$.dryRun").value(false))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.created").value(2))
                .andExpect(jsonPath("$.failed").value(0))
                .andExpect(jsonPath("$.rows[0].status").value("CREATED"))
                .andExpect(jsonPath("$.rows[1].status").value("CREATED"))
                .andReturn();

        Number first = JsonPath.read(result.getResponse().getContentAsString(), "$.rows[0].id");
        School school = schoolRepository.findByIdAndActiveTrue(first.longValue()).orElseThrow();
        assertEquals("Hillside Campus", school.getName());
        assertEquals(StatusEnum.ACTIVE, school.getStatus(), "a blank status takes the column default");
    }

    @Test
    void aDryRunAppliesTheSameRulesAndWritesNothing() throws Exception {
        long before = schoolRepository.count();
        imports("schools", body(true,
                        row(2, "{\"name\":\"Ghost Campus\"}"),
                        row(3, "{\"name\":\"Confused Campus\",\"status\":\"maybe\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dryRun").value(true))
                .andExpect(jsonPath("$.valid").value(1))
                .andExpect(jsonPath("$.created").value(0))
                .andExpect(jsonPath("$.failed").value(1))
                .andExpect(jsonPath("$.rows[0].status").value("VALID"))
                .andExpect(jsonPath("$.rows[1].status").value("FAILED"))
                .andExpect(jsonPath("$.rows[1].message").value("status must be one of ACTIVE, INACTIVE"));

        assertEquals(before, schoolRepository.count(), "a dry run must not persist anything");
    }

    @Test
    void aValueThatAlreadyExistsFailsThatRowOnly() throws Exception {
        courses.create(new CourseRequest("IMPDUP", "Already Here"));
        imports("courses", body(false,
                        row(2, "{\"code\":\"impdup\",\"name\":\"Duplicate\"}"),
                        row(3, "{\"code\":\"IMPNEW\",\"name\":\"New\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(1))
                .andExpect(jsonPath("$.failed").value(1))
                .andExpect(jsonPath("$.rows[0].status").value("FAILED"))
                .andExpect(jsonPath("$.rows[0].message").value("Course code already exists"))
                .andExpect(jsonPath("$.rows[1].status").value("CREATED"));

        assertTrue(courseRepository.existsByCodeIgnoreCase("IMPNEW"));
    }

    @Test
    void aDuplicateInsideTheFilePointsAtTheRowThatClaimedTheValueFirst() throws Exception {
        imports("programmes", body(false,
                        row(2, "{\"code\":\"IMPPROG\",\"name\":\"First\",\"durationYears\":\"3\"}"),
                        row(3, "{\"code\":\"impprog\",\"name\":\"Second\",\"durationYears\":\"3\"}"),
                        row(4, "{\"code\":\"IMPPROG2\",\"name\":\"Third\",\"durationYears\":\"four\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(1))
                .andExpect(jsonPath("$.failed").value(2))
                .andExpect(jsonPath("$.rows[1].status").value("FAILED"))
                .andExpect(jsonPath("$.rows[1].message").value("Duplicate code in file (row 2)"))
                .andExpect(jsonPath("$.rows[2].message").value("durationYears must be a whole number"));
    }

    @Test
    void aRowThatBreaksAConstraintFailsAloneWithItsFieldErrorsAndLeavesNoAccount() throws Exception {
        school("Import Field Errors Campus");
        imports("students", body(false,
                        row(2, "{\"firstName\":\"Bad\",\"surname\":\"Email\",\"email\":\"not-an-email\","
                                + "\"schoolName\":\"Import Field Errors Campus\","
                                + "\"username\":\"import_bad_email\",\"password\":\"password1\"}"),
                        row(3, "{\"firstName\":\"Short\",\"surname\":\"Password\","
                                + "\"email\":\"short.password@example.com\","
                                + "\"schoolName\":\"Import Field Errors Campus\","
                                + "\"username\":\"import_short_password\",\"password\":\"short\"}"),
                        row(4, "{\"firstName\":\"Good\",\"surname\":\"Student\","
                                + "\"email\":\"good.student@example.com\","
                                + "\"schoolName\":\"Import Field Errors Campus\","
                                + "\"username\":\"import_good_student\",\"password\":\"password1\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(1))
                .andExpect(jsonPath("$.failed").value(2))
                .andExpect(jsonPath("$.rows[0].message").value("Please correct the highlighted fields."))
                .andExpect(jsonPath("$.rows[0].fieldErrors.email").exists())
                .andExpect(jsonPath("$.rows[1].fieldErrors.password").exists())
                .andExpect(jsonPath("$.rows[2].status").value("CREATED"));

        // The profile was refused after its account had been inserted: the row's transaction took it back.
        assertFalse(userRepository.existsByUsernameIgnoreCase("import_bad_email"));
        assertTrue(userRepository.existsByUsernameIgnoreCase("import_good_student"));
    }

    @Test
    void aRowThatFailsAfterItsAccountWasCreatedLeavesNoAccountBehind() throws Exception {
        Long schoolId = school("Import Rollback Campus");
        Long userId = users.create(new UserRequest("import_taken", PASSWORD, roleId(RoleEnum.STUDENT))).id();
        students.create(new StudentRequest(
                "Ann", "Other", "taken@example.com", null, null, schoolId, userId));

        imports("students", body(false,
                        row(2, "{\"firstName\":\"A\",\"surname\":\"B\",\"email\":\"taken@example.com\","
                                + "\"schoolName\":\"Import Rollback Campus\","
                                + "\"username\":\"import_orphan\",\"password\":\"password1\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[0].message").value("Student email already exists"));

        assertFalse(
                userRepository.existsByUsernameIgnoreCase("import_orphan"),
                "the account must roll back together with the student");
    }

    @Test
    void aRowThatNamesAMissingOrAmbiguousSchoolIsRejected() throws Exception {
        school("Import Twin Campus");
        school("Import Twin Campus");
        school("Import Singular Campus");
        imports("staff", body(true,
                        row(2, "{\"firstName\":\"No\",\"lastName\":\"School\","
                                + "\"email\":\"no.school@example.com\",\"schoolName\":\"Nowhere Campus\","
                                + "\"username\":\"import_no_school\",\"password\":\"password1\"}"),
                        row(3, "{\"firstName\":\"Two\",\"lastName\":\"Schools\","
                                + "\"email\":\"two.schools@example.com\",\"schoolName\":\"Import Twin Campus\","
                                + "\"username\":\"import_two_schools\",\"password\":\"password1\"}"),
                        row(4, "{\"firstName\":\"Long\",\"lastName\":\"Gender\",\"gender\":\"Male\","
                                + "\"email\":\"long.gender@example.com\","
                                + "\"schoolName\":\"Import Singular Campus\","
                                + "\"username\":\"import_long_gender\",\"password\":\"password1\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(0))
                .andExpect(jsonPath("$.rows[0].message").value("School not found: Nowhere Campus"))
                .andExpect(jsonPath("$.rows[1].message")
                        .value("Schools named Import Twin Campus are ambiguous (2); rename one first"))
                .andExpect(jsonPath("$.rows[2].message").value("gender must be a single letter"));
    }

    @Test
    void aStudentRowCreatesASignInAccountWithTheStudentRole() throws Exception {
        Long campus = school("Import Account Campus");
        MvcResult result = imports("students", body(false,
                        row(2, "{\"firstName\":\"Mary\",\"surname\":\"Moyo\","
                                + "\"email\":\"mary.moyo@example.com\","
                                + "\"schoolName\":\"Import Account Campus\","
                                + "\"username\":\"import_mary\",\"password\":\"password1\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[0].status").value("CREATED"))
                .andReturn();

        String json = result.getResponse().getContentAsString();
        assertFalse(json.contains("password1"), "a password must never come back in a report");
        Number id = JsonPath.read(json, "$.rows[0].id");
        Student student = studentRepository.findByIdAndActiveTrue(id.longValue()).orElseThrow();
        assertTrue(student.getStudentNumber().startsWith("STU-"), "the number is generated, not imported");
        assertEquals("mary.moyo@example.com", student.getEmail());

        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"import_mary\",\"password\":\"password1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("STUDENT"))
                // The account belongs to the row's school (T1c), so its session carries the campus.
                .andExpect(jsonPath("$.school.id").value(campus.intValue()));
    }

    @Test
    void aStaffRowIsALecturerWithALecturerAccount() throws Exception {
        Long campus = school("Import Staff Campus");
        MvcResult result = imports("staff", body(false,
                        row(2, "{\"firstName\":\"Eli\",\"lastName\":\"Moyo\","
                                + "\"email\":\"eli.moyo@example.com\","
                                + "\"schoolName\":\"Import Staff Campus\","
                                + "\"username\":\"import_eli\",\"password\":\"password1\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[0].status").value("CREATED"))
                .andReturn();

        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.rows[0].id");
        Staff imported = staffRepository.findByIdAndActiveTrue(id.longValue()).orElseThrow();
        // The file carries no `type`: the target only ever creates teaching rows (specs/10 §8).
        assertEquals(StaffType.LECTURER, imported.getType());

        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"import_eli\",\"password\":\"password1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("LECTURER"))
                .andExpect(jsonPath("$.school.id").value(campus.intValue()));
    }

    @Test
    void aRequestThatCannotBeReportedRowByRowIsRejectedUpFront() throws Exception {
        imports("schools", body(false))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Import needs at least one row"));
        imports("campuses", body(false, row(2, "{\"name\":\"Nobody\"}")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Unknown import resource: campuses; "
                        + "expected one of schools, programmes, courses, students, staff"));

        StringBuilder tooMany = new StringBuilder();
        for (int index = 0; index < ImportService.MAX_ROWS + 1; index++) {
            tooMany.append(index == 0 ? "" : ",").append(row(index + 2, "{\"name\":\"Row " + index + "\"}"));
        }
        imports("schools", "{\"dryRun\":true,\"rows\":[" + tooMany + "]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("Import is limited to 500 rows per request; split the file"));
    }

    @Test
    void importingIsAnAdminWriteBehindCsrf() throws Exception {
        String payload = body(true, row(2, "{\"name\":\"Anonymous Campus\"}"));
        // An anonymous unsafe call stops at the token filter first: 403, exactly like every other write.
        mvc.perform(post("/api/imports/schools")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/imports/schools")
                        .with(LECTURER)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/imports/schools")
                        .with(ADMIN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/imports")).andExpect(status().isUnauthorized());
    }
}
