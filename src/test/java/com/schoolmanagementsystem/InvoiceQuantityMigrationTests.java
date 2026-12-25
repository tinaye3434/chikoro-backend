package com.schoolmanagementsystem;

import java.sql.DriverManager;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationVersion;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class InvoiceQuantityMigrationTests {
    @Test
    void addsPositiveQuantityWithDefaultOneForExistingInvoiceLines() throws Exception {
        String url = "jdbc:h2:mem:invoice_quantity;MODE=MariaDB;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE";
        Flyway.configure().dataSource(url, "sa", "").target(MigrationVersion.fromVersion("11")).load().migrate();
        try (var connection = DriverManager.getConnection(url, "sa", "");
                var statement = connection.createStatement()) {
            String stamp = "CURRENT_TIMESTAMP";
            statement.executeUpdate("INSERT INTO schools (id, name, status, created_at, updated_at, active) VALUES (1, 'School', 'ACTIVE', " + stamp + ", " + stamp + ", TRUE)");
            statement.executeUpdate("INSERT INTO roles (id, name, created_at, updated_at, active) VALUES (100, 'STUDENT', " + stamp + ", " + stamp + ", TRUE)");
            statement.executeUpdate("INSERT INTO users (id, username, password, role_id, created_at, updated_at, active) VALUES (1, 'student', 'hash', 100, " + stamp + ", " + stamp + ", TRUE)");
            statement.executeUpdate("INSERT INTO students (id, first_name, surname, email, student_number, school_id, user_id, created_at, updated_at, active) VALUES (1, 'Ada', 'Moyo', 'ada@example.test', 'S1', 1, 1, " + stamp + ", " + stamp + ", TRUE)");
            statement.executeUpdate("INSERT INTO academic_years (id, name, start_date, end_date, created_at, updated_at, active) VALUES (1, '2026', DATE '2026-01-01', DATE '2026-12-31', " + stamp + ", " + stamp + ", TRUE)");
            statement.executeUpdate("INSERT INTO terms (id, name, term_number, start_date, end_date, academic_year_id, created_at, updated_at, active) VALUES (1, 'Term 1', 1, DATE '2026-01-01', DATE '2026-04-30', 1, " + stamp + ", " + stamp + ", TRUE)");
            statement.executeUpdate("INSERT INTO fee_types (id, code, name, created_at, updated_at, active) VALUES (1, 'FEE', 'Fee', " + stamp + ", " + stamp + ", TRUE)");
            statement.executeUpdate("INSERT INTO invoices (id, invoice_number, school_id, student_id, term_id, total_amount, amount_paid, balance, currency, status, created_at, updated_at, active) VALUES (1, 'INV-OLD', 1, 1, 1, 50.00, 20.00, 30.00, 'USD', 'PARTIALLY_PAID', " + stamp + ", " + stamp + ", TRUE)");
            statement.executeUpdate("INSERT INTO invoice_items (id, invoice_id, fee_type_id, amount, created_at, updated_at, active) VALUES (1, 1, 1, 50.00, " + stamp + ", " + stamp + ", TRUE)");
            statement.executeUpdate("INSERT INTO payments (id, school_id, invoice_id, amount, receipt_number, status, created_at, updated_at, active) VALUES (1, 1, 1, 20.00, 'RCT-OLD', 'COMPLETED', " + stamp + ", " + stamp + ", TRUE)");
        }
        Flyway.configure().dataSource(url, "sa", "").load().migrate();
        try (var connection = DriverManager.getConnection(url, "sa", "")) {
            try (var rows = connection.createStatement().executeQuery(
                    """
                    SELECT i.quantity, i.amount, v.total_amount, v.amount_paid, v.balance, p.amount
                    FROM invoice_items i JOIN invoices v ON v.id = i.invoice_id
                    JOIN payments p ON p.invoice_id = v.id WHERE i.id = 1
                    """)) {
                assertTrue(rows.next());
                assertEquals(1, rows.getInt(1));
                assertEquals(new java.math.BigDecimal("50.00"), rows.getBigDecimal(2));
                assertEquals(new java.math.BigDecimal("50.00"), rows.getBigDecimal(3));
                assertEquals(new java.math.BigDecimal("20.00"), rows.getBigDecimal(4));
                assertEquals(new java.math.BigDecimal("30.00"), rows.getBigDecimal(5));
                assertEquals(new java.math.BigDecimal("20.00"), rows.getBigDecimal(6));
            }
            try (var statement = connection.createStatement()) {
                org.junit.jupiter.api.Assertions.assertThrows(java.sql.SQLException.class,
                        () -> statement.executeUpdate("UPDATE invoice_items SET quantity = 0 WHERE id = 1"));
            }
        }
    }
}
