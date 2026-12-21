package com.schoolmanagementsystem;

import java.math.BigDecimal;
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
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * `V3__national_calendar_and_price_list.sql` is the one migration that merges rows, and the H2 database
 * the other suites use is empty when it runs. This test gives it real data: it migrates a scratch H2
 * database to `V2`, writes a per-school calendar and price list that the national keys would reject,
 * then migrates to the latest version and checks the rule `specs/21-database-and-migrations.md`
 * documents - oldest academic year wins, newest fee amount wins, invoices keep pointing at a term.
 */
class MigrationMergeTests {
    private static final String URL =
            "jdbc:h2:mem:v3_merge;MODE=MariaDB;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE";

    @Test
    void mergesThePerSchoolCalendarAndPriceList() throws Exception {
        migrateTo("2");
        try (Connection connection = DriverManager.getConnection(URL, "sa", "")) {
            seed(connection);
        }
        migrateTo(null);

        try (Connection connection = DriverManager.getConnection(URL, "sa", "")) {
            // One calendar for the country: the oldest row (id 1) survives, and the school column is gone.
            assertEquals(1, count(connection, "SELECT COUNT(*) FROM academic_years"));
            assertEquals(1, id(connection, "SELECT id FROM academic_years"));
            assertFalse(hasColumn(connection, "academic_years", "school_id"));

            // The duplicate name is gone. "Term 1" of the losing year collided with the survivor's and
            // went with it, "Term 2" had no counterpart and moved to the surviving year.
            assertEquals(2, count(connection, "SELECT COUNT(*) FROM terms"));
            assertEquals(1, count(connection, "SELECT COUNT(*) FROM terms WHERE id = 1"));
            assertEquals(1, id(connection, "SELECT academic_year_id FROM terms WHERE id = 3"));

            // The class linked to both years keeps one link, and every class points at the survivor.
            assertEquals(1, count(connection, "SELECT COUNT(*) FROM class_academic_years"));
            assertEquals(1, id(connection, "SELECT academic_year_id FROM class_academic_years"));
            assertFalse(hasColumn(connection, "class_academic_years", "study_year"));
            assertEquals(0, count(connection,
                    "SELECT COUNT(*) FROM classes WHERE start_academic_year_id <> 1"));
            assertEquals(0, count(connection,
                    "SELECT COUNT(*) FROM classes WHERE end_academic_year_id <> 1"));

            // Money outlives the dropped term: the invoice follows the surviving "Term 1".
            assertEquals(1, id(connection, "SELECT term_id FROM invoices WHERE id = 1"));

            // The price list keeps the most recently updated row for the fee type and currency.
            assertEquals(1, count(connection, "SELECT COUNT(*) FROM fee_structure"));
            assertEquals(2, id(connection, "SELECT id FROM fee_structure"));
            assertEquals(0, new BigDecimal("150.00").compareTo(
                    decimal(connection, "SELECT amount FROM fee_structure")));
            assertFalse(hasColumn(connection, "fee_structure", "school_id"));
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

    /** Rows as the pre-V3 schema allowed them: one calendar and one price per school. */
    private static void seed(Connection connection) throws SQLException {
        String stamp = "TIMESTAMP '2026-01-01 00:00:00'";
        String later = "TIMESTAMP '2026-02-01 00:00:00'";
        String[] statements = {
            """
            INSERT INTO schools (id, name, status, created_at, updated_at, active)
            VALUES (1, 'Campus A', 'ACTIVE', %1$s, %1$s, TRUE),
                   (2, 'Campus B', 'ACTIVE', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO academic_years (id, name, start_date, end_date, school_id,
                                        created_at, updated_at, active)
            VALUES (1, '2026', DATE '2026-01-01', DATE '2026-12-31', 1, %1$s, %1$s, TRUE),
                   (2, '2026', DATE '2026-01-01', DATE '2026-12-31', 2, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO terms (id, name, term_number, start_date, end_date, academic_year_id,
                               created_at, updated_at, active)
            VALUES (1, 'Term 1', 1, DATE '2026-01-01', DATE '2026-04-30', 1, %1$s, %1$s, TRUE),
                   (2, 'Term 1', 1, DATE '2026-01-01', DATE '2026-04-30', 2, %1$s, %1$s, TRUE),
                   (3, 'Term 2', 2, DATE '2026-05-01', DATE '2026-08-31', 2, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO programmes (id, code, name, duration_years, created_at, updated_at, active)
            VALUES (1, 'P1', 'Programme 1', 3, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO classes (id, name, school_id, programme_id, start_academic_year_id,
                                 end_academic_year_id, created_at, updated_at, active)
            VALUES (1, 'Class A', 1, 1, 1, 1, %1$s, %1$s, TRUE),
                   (2, 'Class B', 2, 1, 2, 2, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO class_academic_years (id, study_year, class_id, academic_year_id,
                                              created_at, updated_at, active)
            VALUES (1, 1, 1, 1, %1$s, %1$s, TRUE),
                   (2, 2, 1, 2, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO roles (id, name, created_at, updated_at, active)
            VALUES (1, 'STUDENT', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO users (id, username, password, role_id, created_at, updated_at, active)
            VALUES (1, 'student_one', 'hash', 1, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO students (id, first_name, surname, email, student_number, school_id,
                                  user_id, created_at, updated_at, active)
            VALUES (1, 'Ada', 'Lovelace', 'ada@example.com', 'S1', 1, 1, %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO invoices (id, invoice_number, school_id, student_id, term_id,
                                  total_amount, amount_paid, balance, currency, status,
                                  created_at, updated_at, active)
            VALUES (1, 'INV-1', 1, 1, 2, 100.00, 0.00, 100.00, 'USD', 'UNPAID', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO fee_types (id, code, name, created_at, updated_at, active)
            VALUES (1, 'TUITION', 'Tuition', %1$s, %1$s, TRUE)
            """.formatted(stamp),
            """
            INSERT INTO fee_structure (id, fee_type_id, school_id, amount, currency,
                                       created_at, updated_at, active)
            VALUES (1, 1, 1, 100.00, 'USD', %1$s, %1$s, TRUE),
                   (2, 1, 2, 150.00, 'USD', %1$s, %2$s, TRUE)
            """.formatted(stamp, later)
        };
        try (Statement statement = connection.createStatement()) {
            for (String sql : statements) {
                statement.execute(sql);
            }
        }
    }

    private static int count(Connection connection, String sql) throws SQLException {
        return (int) number(connection, sql);
    }

    private static long id(Connection connection, String sql) throws SQLException {
        return number(connection, sql);
    }

    private static BigDecimal decimal(Connection connection, String sql) throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet rows = statement.executeQuery(sql)) {
            assertTrue(rows.next(), "no row for " + sql);
            return rows.getBigDecimal(1);
        }
    }

    private static long number(Connection connection, String sql) throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet rows = statement.executeQuery(sql)) {
            assertTrue(rows.next(), "no row for " + sql);
            return rows.getLong(1);
        }
    }

    private static boolean hasColumn(Connection connection, String table, String column)
            throws SQLException {
        return count(connection, """
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_name = '%s' AND column_name = '%s'
                """.formatted(table, column)) > 0;
    }
}
