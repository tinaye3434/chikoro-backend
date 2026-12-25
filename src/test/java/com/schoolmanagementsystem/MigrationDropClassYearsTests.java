package com.schoolmanagementsystem;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationVersion;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * `V7__drop_class_years.sql` drops the class-academic-year concept (decision D24). The schema the other
 * suites use is empty when it runs, so this test gives it real data: it migrates a scratch H2 database
 * to `V6`, writes a class across two academic years with enrolments (including two students who hold a
 * duplicate enrolment in one year and two classes that offer the same course in the same year), then
 * migrates to the latest version and checks the rule `specs/21-database-and-migrations.md` documents -
 * the class and the year are copied onto every enrolment, the class is copied onto every offering, the
 * duplicate enrolments collapse to one (the representative first, then the active row), the duplicate
 * offering goes with its children, the old table and columns are gone and the new keys refuse repeats.
 */
class MigrationDropClassYearsTests {
    private static final String URL =
            "jdbc:h2:mem:v7_drop_class_years;MODE=MariaDB;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE";

    @Test
    void copiesClassAndYearOntoTheRowsAndDropsTheClassYearTable() throws Exception {
        migrateTo("6");
        try (Connection connection = DriverManager.getConnection(URL, "sa", "")) {
            seed(connection);
        }
        migrateTo("7");

        try (Connection connection = DriverManager.getConnection(URL, "sa", "")) {
            // Every enrolment now names the class and the year its class-year row used to give it.
            assertEquals(1, id(connection,
                    "SELECT school_class_id FROM student_enrollments WHERE id = 1"));
            assertEquals(1, id(connection,
                    "SELECT academic_year_id FROM student_enrollments WHERE id = 1"));
            assertEquals(2, id(connection,
                    "SELECT academic_year_id FROM student_enrollments WHERE id = 2"));
            assertEquals(1, id(connection,
                    "SELECT school_class_id FROM student_enrollments WHERE id = 2"));

            // Two enrolments of one student in one year collapse to the representative row.
            assertEquals(0, count(connection,
                    "SELECT COUNT(*) FROM student_enrollments WHERE id = 5"));
            assertEquals(2, id(connection,
                    "SELECT school_class_id FROM student_enrollments WHERE id = 6"));
            assertEquals(1, id(connection,
                    "SELECT academic_year_id FROM student_enrollments WHERE id = 6"));

            // Without a representative the active row wins over the soft-deleted one.
            assertEquals(0, count(connection,
                    "SELECT COUNT(*) FROM student_enrollments WHERE id = 7"));
            assertEquals(1, count(connection,
                    "SELECT COUNT(*) FROM student_enrollments WHERE id = 8"));

            // Every offering names its class; the duplicate (same class, same course, other year) is
            // gone with its attendance session, record, coursework and annual results.
            assertEquals(0, count(connection, "SELECT COUNT(*) FROM class_courses WHERE id = 2"));
            assertEquals(1, id(connection,
                    "SELECT school_class_id FROM class_courses WHERE id = 1"));
            assertEquals(1, id(connection,
                    "SELECT school_class_id FROM class_courses WHERE id = 3"));
            assertEquals(2, id(connection,
                    "SELECT school_class_id FROM class_courses WHERE id = 4"));
            assertEquals(1, count(connection, "SELECT COUNT(*) FROM attendance_sessions"));
            assertEquals(1, count(connection, "SELECT COUNT(*) FROM attendance_record"));
            assertEquals(1, count(connection, "SELECT COUNT(*) FROM coursework_results"));
            assertEquals(1, count(connection, "SELECT COUNT(*) FROM annual_exam_results"));

            // The table and the two columns the model no longer has are gone.
            assertFalse(hasTable(connection, "class_academic_years"));
            assertFalse(hasColumn(connection, "student_enrollments", "class_academic_year_id"));
            assertFalse(hasColumn(connection, "class_courses", "class_academic_year_id"));

            // One enrolment per student and academic year: `uk_student_academic_year` refuses a second.
            SQLException duplicateEnrollment = assertThrows(SQLException.class, () -> execute(
                    connection,
                    """
                    INSERT INTO student_enrollments (student_id, school_class_id, academic_year_id,
                                                     study_year, enrollment_date, status,
                                                     created_at, updated_at, active)
                    VALUES (1, 1, 1, 1, DATE '2026-01-03', 'ENROLLED',
                            TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00', TRUE)
                    """));
            assertTrue(duplicateEnrollment.getMessage().contains("UK_STUDENT_ACADEMIC_YEAR")
                            || duplicateEnrollment.getMessage().contains("uk_student_academic_year"),
                    duplicateEnrollment.getMessage());

            // One offering per class and course: `uk_class_course` refuses a second.
            SQLException duplicateOffering = assertThrows(SQLException.class, () -> execute(
                    connection,
                    """
                    INSERT INTO class_courses (school_class_id, course_id, lecturer_id,
                                               created_at, updated_at, active)
                    VALUES (1, 1, 1,
                            TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00', TRUE)
                    """));
            assertTrue(duplicateOffering.getMessage().contains("UK_CLASS_COURSE")
                            || duplicateOffering.getMessage().contains("uk_class_course"),
                    duplicateOffering.getMessage());
        }
    }

    private static void migrateTo(String version) {
        var configuration = Flyway.configure()
                .dataSource(URL, "sa", "")
                .locations("classpath:db/migration");
        if (version != null) {
            configuration = configuration.target(MigrationVersion.fromVersion(version));
        }
        configuration.load().migrate();
    }

    /** Rows as the V6 schema allowed them: the class year is still the anchor every row hangs off. */
    private static void seed(Connection connection) throws SQLException {
        String stamp = "TIMESTAMP '2026-01-01 00:00:00'";
        String[] statements = {
            """
            INSERT INTO schools (id, name, status, created_at, updated_at, active)
            VALUES (1, 'Campus A', 'ACTIVE', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO academic_years (id, name, start_date, end_date, created_at, updated_at, active)
            VALUES (1, '2026', DATE '2026-01-01', DATE '2026-12-31', %1$s, %1$s, TRUE),
                   (2, '2027', DATE '2027-01-01', DATE '2027-12-31', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO programmes (id, code, name, duration_years, created_at, updated_at, active)
            VALUES (1, 'P1', 'Programme 1', 4, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO classes (id, name, school_id, programme_id, start_academic_year_id,
                                 end_academic_year_id, created_at, updated_at, active)
            VALUES (1, 'Class A', 1, 1, 1, 2, %1$s, %1$s, TRUE),
                   (2, 'Class B', 1, 1, 1, 2, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO terms (id, name, term_number, start_date, end_date, academic_year_id,
                               created_at, updated_at, active)
            VALUES (1, 'Term 1', 1, DATE '2026-01-10', DATE '2026-04-30', 1, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO courses (id, code, name, created_at, updated_at, active)
            VALUES (1, 'C1', 'Course 1', %1$s, %1$s, TRUE),
                   (2, 'C2', 'Course 2', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO class_academic_years (id, class_id, academic_year_id, created_at, updated_at,
                                              active)
            VALUES (1, 1, 1, %1$s, %1$s, TRUE),
                   (2, 1, 2, %1$s, %1$s, TRUE),
                   (3, 2, 1, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO roles (name, created_at, updated_at, active)
            VALUES ('STUDENT', %1$s, %1$s, TRUE),
                   ('LECTURER', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO users (id, username, password, role_id, created_at, updated_at, active)
            VALUES (1, 'student_one', 'hash', (SELECT id FROM roles WHERE name = 'STUDENT'),
                    %1$s, %1$s, TRUE),
                   (2, 'student_two', 'hash', (SELECT id FROM roles WHERE name = 'STUDENT'),
                    %1$s, %1$s, TRUE),
                   (3, 'student_three', 'hash', (SELECT id FROM roles WHERE name = 'STUDENT'),
                    %1$s, %1$s, TRUE),
                   (4, 'student_four', 'hash', (SELECT id FROM roles WHERE name = 'STUDENT'),
                    %1$s, %1$s, TRUE),
                   (5, 'student_five', 'hash', (SELECT id FROM roles WHERE name = 'STUDENT'),
                    %1$s, %1$s, TRUE),
                   (6, 'lecturer_one', 'hash', (SELECT id FROM roles WHERE name = 'LECTURER'),
                    %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO students (id, first_name, surname, email, student_number, school_id,
                                  user_id, created_at, updated_at, active)
            VALUES (1, 'Ada', 'Lovelace', 'ada@example.com', 'S1', 1, 1, %1$s, %1$s, TRUE),
                   (2, 'Grace', 'Hopper', 'grace@example.com', 'S2', 1, 2, %1$s, %1$s, TRUE),
                   (3, 'Alan', 'Turing', 'alan@example.com', 'S3', 1, 3, %1$s, %1$s, TRUE),
                   (4, 'Edsger', 'Dijkstra', 'edsger@example.com', 'S4', 1, 4, %1$s, %1$s, TRUE),
                   (5, 'Barbara', 'Liskov', 'barbara@example.com', 'S5', 1, 5, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO student_enrollments (id, student_id, class_academic_year_id, study_year,
                                             enrollment_date, status, class_representative,
                                             created_at, updated_at, active)
            VALUES (1, 1, 1, 1, DATE '2026-01-02', 'ENROLLED', FALSE, %1$s, %1$s, TRUE),
                   (2, 1, 2, 2, DATE '2027-01-02', 'ENROLLED', FALSE, %1$s, %1$s, TRUE),
                   (3, 2, 1, 1, DATE '2026-01-02', 'ENROLLED', TRUE, %1$s, %1$s, TRUE),
                   (5, 4, 1, 1, DATE '2026-01-02', 'ENROLLED', FALSE, %1$s, %1$s, TRUE),
                   (6, 4, 3, 1, DATE '2026-01-02', 'ENROLLED', TRUE, %1$s, %1$s, TRUE),
                   (7, 5, 1, 1, DATE '2026-01-02', 'WITHDRAWN', FALSE, %1$s, %1$s, FALSE),
                   (8, 5, 3, 1, DATE '2026-01-02', 'ENROLLED', FALSE, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO staff (id, first_name, last_name, gender, email, user_id, school_id,
                               created_at, updated_at, active)
            VALUES (1, 'John', 'Smith', 'M', 'john@example.com', 6, 1, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO class_courses (id, class_academic_year_id, course_id, lecturer_id,
                                       created_at, updated_at, active)
            VALUES (1, 1, 1, 1, %1$s, %1$s, TRUE),
                   (2, 2, 1, 1, %1$s, %1$s, TRUE),
                   (3, 1, 2, 1, %1$s, %1$s, TRUE),
                   (4, 3, 1, 1, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO attendance_sessions (id, class_course_id, term_id, session_date,
                                             created_at, updated_at, active)
            VALUES (1, 1, 1, DATE '2026-02-01', %1$s, %1$s, TRUE),
                   (2, 2, 1, DATE '2026-02-02', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO attendance_record (id, attendance_session_id, student_id, status,
                                           created_at, updated_at, active)
            VALUES (1, 1, 1, TRUE, %1$s, %1$s, TRUE),
                   (2, 2, 1, TRUE, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO coursework_results (id, student_id, class_course_id, term_id, mark, max_mark,
                                            status, created_at, updated_at, active)
            VALUES (1, 1, 1, 1, 60.00, 100.00, 'PASS', %1$s, %1$s, TRUE),
                   (2, 1, 2, 1, 60.00, 100.00, 'PASS', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO annual_exam_results (id, student_id, class_course_id, mark, max_mark, status,
                                             created_at, updated_at, active)
            VALUES (1, 1, 1, 60.00, 100.00, 'PASS', %1$s, %1$s, TRUE),
                   (2, 1, 2, 60.00, 100.00, 'PASS', %1$s, %1$s, TRUE)
            """.formatted(stamp)
        };
        for (String sql : statements) {
            execute(connection, sql);
        }
    }

    private static void execute(Connection connection, String sql) throws SQLException {
        try (Statement statement = connection.createStatement()) {
            statement.execute(sql);
        }
    }

    private static long count(Connection connection, String sql) throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet rows = statement.executeQuery(sql)) {
            assertTrue(rows.next(), "no row for " + sql);
            return rows.getLong(1);
        }
    }

    private static long id(Connection connection, String sql) throws SQLException {
        return count(connection, sql);
    }

    private static boolean hasColumn(Connection connection, String table, String column)
            throws SQLException {
        return count(connection, """
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_name = '%s' AND column_name = '%s'
                """.formatted(table, column)) > 0;
    }

    private static boolean hasTable(Connection connection, String table) throws SQLException {
        return count(connection, """
                SELECT COUNT(*) FROM information_schema.tables
                WHERE table_name = '%s'
                """.formatted(table)) > 0;
    }
}
