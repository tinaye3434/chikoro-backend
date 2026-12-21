package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.CourseRequest;
import com.schoolmanagementsystem.dto.ImportCatalog;
import com.schoolmanagementsystem.dto.ImportCatalog.ColumnType;
import com.schoolmanagementsystem.dto.ImportCatalog.ImportColumn;
import com.schoolmanagementsystem.dto.ImportCatalog.ImportResource;
import com.schoolmanagementsystem.dto.ImportReport;
import com.schoolmanagementsystem.dto.ImportReport.RowResult;
import com.schoolmanagementsystem.dto.ImportReport.Status;
import com.schoolmanagementsystem.dto.ImportRequest;
import com.schoolmanagementsystem.dto.ProgrammeRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolRequest;
import com.schoolmanagementsystem.dto.StaffRequest;
import com.schoolmanagementsystem.dto.StudentRequest;
import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.enums.StaffType;
import com.schoolmanagementsystem.enums.StatusEnum;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.exception.ForbiddenException;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.security.SessionCampus;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Bulk import of the files a school already keeps in a spreadsheet.
 *
 * <p>One table ({@link #targets}) says, per resource, which columns a file may carry, which of them are
 * required, which cell values are legal, and how a row becomes a record. The catalog endpoint, the
 * checks and the writes all read that table, so a column can never be advertised and then rejected.
 *
 * <p>Rows are independent: each one runs in its own transaction through the same service the CRUD
 * endpoints use, so a row that fails is reported and rolled back while the rows around it commit. A dry
 * run executes exactly the same statements and constraints and then rolls back, which is what makes it
 * an honest preview rather than a second set of rules.
 */
@Service
public class ImportService {
    private static final Logger log = LoggerFactory.getLogger(ImportService.class);

    /** Bigger files are a sign the caller should split them, not a batch a person can act on. */
    public static final int MAX_ROWS = 500;

    private static final List<String> STATUSES = List.of(StatusEnum.ACTIVE.name(), StatusEnum.INACTIVE.name());
    private static final List<String> GENDERS = List.of("M", "F");

    private final Map<String, ImportTarget> targets = new LinkedHashMap<>();
    private final TransactionTemplate rowTransaction;
    private final Validator validator;
    private final UserService users;
    private final SchoolRepository schoolRepository;
    private final RoleRepository roleRepository;

    public ImportService(
            PlatformTransactionManager transactionManager,
            Validator validator,
            SchoolService schools,
            ProgrammeService programmes,
            CourseService courses,
            StudentService students,
            StaffService staff,
            UserService users,
            SchoolRepository schoolRepository,
            RoleRepository roleRepository) {
        this.validator = validator;
        this.users = users;
        this.schoolRepository = schoolRepository;
        this.roleRepository = roleRepository;
        this.rowTransaction = new TransactionTemplate(transactionManager);
        // One transaction per row: a rejected row must not take the valid ones down with it.
        this.rowTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

        // Declared in the order the files must be imported: a row that names a school needs it to exist.
        target("schools", "Schools",
                List.of(
                        text("name", true, "Main Campus"),
                        email("email", false, "info@maincampus.example"),
                        text("phoneNumber", false, "+263 77 123 4567"),
                        text("address", false, "1 Main Street, Harare"),
                        choice("status", false, "ACTIVE", STATUSES, StatusEnum.ACTIVE.name())),
                List.of(),
                values -> schools.create(valid(new SchoolRequest(
                        values.get("name"),
                        values.get("email"),
                        values.get("phoneNumber"),
                        values.get("address"),
                        status(values)))));
        target("programmes", "Programmes",
                List.of(
                        text("code", true, "BSC-CS"),
                        text("name", true, "BSc Computer Science"),
                        number("durationYears", true, "4")),
                List.of("code"),
                values -> programmes.create(valid(new ProgrammeRequest(
                        values.get("code"),
                        values.get("name"),
                        integer(values, "durationYears")))));
        target("courses", "Courses",
                List.of(
                        text("code", true, "CS101"),
                        text("name", true, "Introduction to Programming")),
                List.of("code"),
                values -> courses.create(valid(new CourseRequest(
                        values.get("code"),
                        values.get("name")))));
        // A student or staff row brings its own sign-in account with the credentials the school wants
        // to hand out; a record created one at a time over the API derives them instead (D22).
        target("students", "Students",
                List.of(
                        text("firstName", true, "Jane"),
                        text("surname", true, "Doe"),
                        email("email", true, "jane.doe@example.com"),
                        text("address", false, "12 Second Street, Harare"),
                        text("phoneNumber", false, "+263 77 987 6543"),
                        text("schoolName", true, "Main Campus"),
                        text("username", true, "jane.doe"),
                        password("password", "ChangeMe123")),
                List.of("email", "username"),
                values -> {
                    Long schoolId = SessionCampus.resolve(
                            schoolId(values.get("schoolName")), "A school office imports its own school");
                    // Account and profile share the row's transaction: a rejected profile leaves no user.
                    Long userId = account(
                            values.get("username"), values.get("password"), RoleEnum.STUDENT, schoolId);
                    return students.create(valid(new StudentRequest(
                            values.get("firstName"),
                            values.get("surname"),
                            values.get("email"),
                            values.get("address"),
                            values.get("phoneNumber"),
                            schoolId,
                            userId)));
                });
        target("staff", "Staff",
                List.of(
                        text("firstName", true, "Alan"),
                        text("lastName", true, "Kay"),
                        letter("gender", "M"),
                        email("email", true, "alan.kay@example.com"),
                        text("phoneNumber", false, "+263 77 555 0100"),
                        text("schoolName", true, "Main Campus"),
                        text("username", true, "alan.kay"),
                        password("password", "ChangeMe123")),
                List.of("username"),
                values -> {
                    Long schoolId = SessionCampus.resolve(
                            schoolId(values.get("schoolName")), "A school office imports its own school");
                    Long userId = account(
                            values.get("username"), values.get("password"), RoleEnum.LECTURER, schoolId);
                    return staff.create(valid(new StaffRequest(
                            values.get("firstName"),
                            values.get("lastName"),
                            character(values, "gender"),
                            values.get("email"),
                            values.get("phoneNumber"),
                            StaffType.LECTURER,
                            userId,
                            schoolId)));
                });
    }

    public ImportCatalog catalog() {
        return new ImportCatalog(targets.values().stream().map(ImportTarget::toResource).toList());
    }

    /**
     * Runs every row, in order, and reports each verdict.
     *
     * @throws BusinessValidationException for a request that cannot be reported row by row: an unknown
     *     resource, no rows, or too many rows.
     */
    public ImportReport run(String resource, ImportRequest request) {
        ImportTarget target = targets.get(resource);
        if (target == null) {
            throw new BusinessValidationException("Unknown import resource: " + resource
                    + "; expected one of " + String.join(", ", targets.keySet()));
        }
        List<ImportRequest.Row> rows = request == null ? null : request.rows();
        if (rows == null || rows.isEmpty()) {
            throw new BusinessValidationException("Import needs at least one row");
        }
        if (rows.size() > MAX_ROWS) {
            throw new BusinessValidationException(
                    "Import is limited to " + MAX_ROWS + " rows per request; split the file");
        }
        boolean dryRun = request.dryRun();
        List<RowResult> results = new ArrayList<>(rows.size());
        Map<String, Integer> seen = new HashMap<>();
        for (ImportRequest.Row row : rows) {
            RowResult duplicate = duplicate(target, row, seen);
            results.add(duplicate == null ? importRow(target, row, dryRun) : duplicate);
        }
        return new ImportReport(
                resource,
                dryRun,
                results.size(),
                count(results, Status.VALID),
                count(results, Status.CREATED),
                count(results, Status.FAILED),
                results);
    }

    private static int count(List<RowResult> results, Status status) {
        return (int) results.stream().filter(result -> result.status() == status).count();
    }

    /**
     * A duplicate inside one file passes the database checks one row at a time, so it is caught here
     * instead, naming the row that already claimed the value.
     */
    private static RowResult duplicate(ImportTarget target, ImportRequest.Row row, Map<String, Integer> seen) {
        for (String field : target.naturalKeys()) {
            String value = row.values() == null ? null : row.values().get(field);
            if (value == null || value.isBlank()) {
                continue;
            }
            String key = field + "=" + value.trim().toLowerCase(Locale.ROOT);
            Integer first = seen.putIfAbsent(key, row.rowNumber());
            if (first != null) {
                return failed(row.rowNumber(), "Duplicate " + field + " in file (row " + first + ")");
            }
        }
        return null;
    }

    private RowResult importRow(ImportTarget target, ImportRequest.Row row, boolean dryRun) {
        try {
            ResourceResponse created = rowTransaction.execute(transaction -> {
                ResourceResponse response = target.creator().create(normalize(target, row.values()));
                if (dryRun) {
                    // Same statements, same constraints, same messages - then throw it all away.
                    transaction.setRollbackOnly();
                }
                return response;
            });
            if (created == null) {
                throw new IllegalStateException("Row transaction returned no result");
            }
            return new RowResult(
                    row.rowNumber(), dryRun ? Status.VALID : Status.CREATED, created.id(), null, Map.of());
        } catch (InvalidRowException ex) {
            return new RowResult(
                    row.rowNumber(), Status.FAILED, null, "Please correct the highlighted fields.", ex.fieldErrors());
        } catch (NotFoundException | BusinessValidationException | ConflictException | ForbiddenException ex) {
            return failed(row.rowNumber(), ex.getMessage());
        } catch (DataIntegrityViolationException ex) {
            return failed(row.rowNumber(), "The operation conflicts with existing data");
        } catch (RuntimeException ex) {
            log.error("Import of {} failed at row {}", target.resource(), row.rowNumber(), ex);
            return failed(row.rowNumber(), "Unexpected server error");
        }
    }

    private static RowResult failed(int rowNumber, String message) {
        return new RowResult(rowNumber, Status.FAILED, null, message, Map.of());
    }

    private void target(
            String resource, String label, List<ImportColumn> columns, List<String> naturalKeys, RowCreator creator) {
        targets.put(resource, new ImportTarget(resource, label, columns, naturalKeys, creator));
    }

    /** Trims every cell once, applies the column defaults and rejects a blank required cell. */
    private static Map<String, String> normalize(ImportTarget target, Map<String, String> raw) {
        Map<String, String> values = new LinkedHashMap<>();
        for (ImportColumn column : target.columns()) {
            String cell = raw == null ? null : raw.get(column.name());
            String value = cell == null ? "" : cell.trim();
            if (value.isEmpty()) {
                if (column.defaultValue() != null) {
                    values.put(column.name(), column.defaultValue());
                } else if (column.required()) {
                    throw new BusinessValidationException(column.name() + " is required");
                }
                continue;
            }
            if (column.type() == ColumnType.ENUM && !column.allowed().contains(value.toUpperCase(Locale.ROOT))) {
                throw new BusinessValidationException(
                        column.name() + " must be one of " + String.join(", ", column.allowed()));
            }
            values.put(column.name(), value);
        }
        return values;
    }

    /** The same bean validation the controllers get, so a file cannot carry a value the API rejects. */
    private <T> T valid(T request) {
        Set<ConstraintViolation<T>> violations = validator.validate(request);
        if (!violations.isEmpty()) {
            Map<String, String> fieldErrors = new LinkedHashMap<>();
            for (ConstraintViolation<T> violation : violations) {
                fieldErrors.putIfAbsent(violation.getPropertyPath().toString(), violation.getMessage());
            }
            throw new InvalidRowException(fieldErrors);
        }
        return request;
    }

    private static Integer integer(Map<String, String> values, String name) {
        String value = values.get(name);
        if (value == null) {
            return null;
        }
        try {
            return Integer.valueOf(value);
        } catch (NumberFormatException ex) {
            throw new BusinessValidationException(name + " must be a whole number");
        }
    }

    private static Character character(Map<String, String> values, String name) {
        String value = values.get(name);
        if (value == null) {
            return null;
        }
        if (value.length() != 1) {
            throw new BusinessValidationException(name + " must be a single letter");
        }
        return Character.toUpperCase(value.charAt(0));
    }

    /** Only reached after {@link #normalize} proved the cell holds one of the declared values. */
    private static StatusEnum status(Map<String, String> values) {
        String value = values.get("status");
        return value == null ? null : StatusEnum.valueOf(value.toUpperCase(Locale.ROOT));
    }

    /**
     * A school is referenced by name, because a file rarely carries database ids. Names are not unique in
     * the schema, so an ambiguous one is an error for a person to resolve rather than a guess.
     */
    private Long schoolId(String name) {
        List<School> matches = schoolRepository.findAll().stream()
                .filter(School::isActive)
                .filter(school -> school.getName().equalsIgnoreCase(name))
                .toList();
        if (matches.isEmpty()) {
            throw new BusinessValidationException("School not found: " + name);
        }
        if (matches.size() > 1) {
            throw new BusinessValidationException(
                    "Schools named " + name + " are ambiguous (" + matches.size() + "); rename one first");
        }
        return matches.getFirst().getId();
    }

    /**
     * The account behind a student or staff row. The role is fixed per resource and is never a column:
     * an import can hand out student and lecturer accounts and nothing else - which is why the staff
     * target creates {@link StaffType#LECTURER} rows only: an accountant or the school office would need
     * the role that goes with it, and that is provisioning, not a spreadsheet (D14). The account belongs
     * to the row's school, the same campus the profile is written to (T1c).
     */
    private Long account(String username, String password, RoleEnum roleName, Long schoolId) {
        Role role = roleRepository
                .findByNameIgnoreCase(roleName.name())
                .orElseThrow(() -> new BusinessValidationException("Role " + roleName.name() + " is missing"));
        return users.create(valid(new UserRequest(username, password, role.getId(), null, schoolId))).id();
    }

    private static ImportColumn text(String name, boolean required, String example) {
        return new ImportColumn(name, required, ColumnType.TEXT, example, List.of(), null);
    }

    private static ImportColumn email(String name, boolean required, String example) {
        return new ImportColumn(name, required, ColumnType.EMAIL, example, List.of(), null);
    }

    private static ImportColumn number(String name, boolean required, String example) {
        return new ImportColumn(name, required, ColumnType.INTEGER, example, List.of(), null);
    }

    private static ImportColumn letter(String name, String example) {
        return new ImportColumn(name, false, ColumnType.CHARACTER, example, GENDERS, null);
    }

    private static ImportColumn password(String name, String example) {
        return new ImportColumn(name, true, ColumnType.PASSWORD, example, List.of(), null);
    }

    private static ImportColumn choice(
            String name, boolean required, String example, List<String> allowed, String defaultValue) {
        return new ImportColumn(name, required, ColumnType.ENUM, example, allowed, defaultValue);
    }

    @FunctionalInterface
    private interface RowCreator {
        ResourceResponse create(Map<String, String> values);
    }

    private record ImportTarget(
            String resource, String label, List<ImportColumn> columns, List<String> naturalKeys, RowCreator creator) {
        ImportResource toResource() {
            return new ImportResource(resource, label, columns);
        }
    }

    /** A row whose cells parsed but broke a request constraint; the report lists the offending fields. */
    private static final class InvalidRowException extends RuntimeException {
        private final Map<String, String> fieldErrors;

        InvalidRowException(Map<String, String> fieldErrors) {
            super("Row does not satisfy the request constraints", null, false, false);
            this.fieldErrors = Map.copyOf(fieldErrors);
        }

        Map<String, String> fieldErrors() {
            return fieldErrors;
        }
    }
}
