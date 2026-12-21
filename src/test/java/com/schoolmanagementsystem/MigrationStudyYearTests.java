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
 * `V6__enrollment_study_year.sql` moves the study year from the class-year row down to each
 * enrolment (decision D23). The schema the other suites use is empty when it runs, so this test
 * gives it real data: it migrates a scratch H2 database to `V5`, writes one class across three
 * academic years with two students sharing a level, then migrates to the latest version and checks
 * the rule `specs/21-database-and-migrations.md` documents - every enrolment inherits the level of
 * its class-year row, the column is gone from `class_academic_years`, and a level is required and
 * positive from then on.
 */
class MigrationStudyYearTests {
    private static final String URL =
            "jdbc:h2:mem:v6_study_year;MODE=MariaDB;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE";

    @Test
    void backfillsTheLevelOntoEveryEnrollment() throws Exception {
        migrateTo("5");
        try (Connection connection = DriverManager.getConnection(URL, "sa", "")) {
            seed(connection);
        }
        migrateTo(null);

        try (Connection connection = DriverManager.getConnection(URL, "sa", "")) {
            // Each enrolment inherits the study year of the class-year row it points at, and two
            // students of one class year both keep the same level.
            assertEquals(1, id(connection, "SELECT study_year FROM student_enrollments WHERE id = 1"));
            assertEquals(2, id(connection, "SELECT study_year FROM student_enrollments WHERE id = 2"));
            assertEquals(3, id(connection, "SELECT study_year FROM student_enrollments WHERE id = 3"));
            assertEquals(2, id(connection, "SELECT study_year FROM student_enrollments WHERE id = 4"));

            // The class year no longer carries a level.
            assertFalse(hasColumn(connection, "class_academic_years", "study_year"));

            // The level is required: the temporary default of the backfill is gone.
            SQLException missingLevel = assertThrows(SQLException.class, () -> execute(connection,
                    """
                    INSERT INTO student_enrollments (student_id, class_academic_year_id,
                                                     enrollment_date, status,
                                                     created_at, updated_at, active)
                    VALUES (1, 2, DATE '2027-01-02', 'ENROLLED',
                            TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00', TRUE)
                    """));
            assertTrue(missingLevel.getMessage().contains("STUDY_YEAR")
                            || missingLevel.getMessage().contains("study_year"),
                    missingLevel.getMessage());

            // The level is positive: `ck_student_enrollment_study_year` refuses a zero.
            SQLException zeroLevel = assertThrows(SQLException.class, () -> execute(connection,
                    "UPDATE student_enrollments SET study_year = 0 WHERE id = 1"));
            assertTrue(zeroLevel.getMessage().contains("CK_STUDENT_ENROLLMENT_STUDY_YEAR")
                            || zeroLevel.getMessage().contains("ck_student_enrollment_study_year"),
                    zeroLevel.getMessage());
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

    /** Rows as the pre-V6 schema allowed them: one level per class year, shared by its students. */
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
                   (2, '2027', DATE '2027-01-01', DATE '2027-12-31', %1$s, %1$s, TRUE),
                   (3, '2028', DATE '2028-01-01', DATE '2028-12-31', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO programmes (id, code, name, duration_years, created_at, updated_at, active)
            VALUES (1, 'P1', 'Programme 1', 4, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO classes (id, name, school_id, programme_id, start_academic_year_id,
                                 end_academic_year_id, created_at, updated_at, active)
            VALUES (1, 'Class A', 1, 1, 1, 3, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO class_academic_years (id, study_year, class_id, academic_year_id,
                                              created_at, updated_at, active)
            VALUES (1, 1, 1, 1, %1$s, %1$s, TRUE),
                   (2, 2, 1, 2, %1$s, %1$s, TRUE),
                   (3, 3, 1, 3, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO roles (name, created_at, updated_at, active)
            VALUES ('STUDENT', %1$s, %1$s, TRUE)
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
                    %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO students (id, first_name, surname, email, student_number, school_id,
                                  user_id, created_at, updated_at, active)
            VALUES (1, 'Ada', 'Lovelace', 'ada@example.com', 'S1', 1, 1, %1$s, %1$s, TRUE),
                   (2, 'Grace', 'Hopper', 'grace@example.com', 'S2', 1, 2, %1$s, %1$s, TRUE),
                   (3, 'Alan', 'Turing', 'alan@example.com', 'S3', 1, 3, %1$s, %1$s, TRUE),
                   (4, 'Edsger', 'Dijkstra', 'edsger@example.com', 'S4', 1, 4, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO student_enrollments (id, student_id, class_academic_year_id, enrollment_date,
                                             status, created_at, updated_at, active)
            VALUES (1, 1, 1, DATE '2026-01-02', 'ENROLLED', %1$s, %1$s, TRUE),
                   (2, 2, 2, DATE '2027-01-02', 'ENROLLED', %1$s, %1$s, TRUE),
                   (3, 3, 3, DATE '2028-01-02', 'ENROLLED', %1$s, %1$s, TRUE),
                   (4, 4, 2, DATE '2027-01-02', 'ENROLLED', %1$s, %1$s, TRUE)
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

    private static long id(Connection connection, String sql) throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet rows = statement.executeQuery(sql)) {
            assertTrue(rows.next(), "no row for " + sql);
            return rows.getLong(1);
        }
    }

    private static boolean hasColumn(Connection connection, String table, String column)
            throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet rows = statement.executeQuery("""
                     SELECT COUNT(*) FROM information_schema.columns
                     WHERE table_name = '%s' AND column_name = '%s'
                     """.formatted(table, column))) {
            assertTrue(rows.next());
            return rows.getLong(1) > 0;
        }
    }
}
