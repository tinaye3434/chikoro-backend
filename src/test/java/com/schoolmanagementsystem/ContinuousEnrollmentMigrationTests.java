package com.schoolmanagementsystem;

import java.sql.DriverManager;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationVersion;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ContinuousEnrollmentMigrationTests {
    @Test
    void preservesAnnualResultLinksAndBackfillsDatedClassHistory() throws Exception {
        String url = "jdbc:h2:mem:continuous_migration;MODE=MariaDB;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE";
        Flyway.configure().dataSource(url, "sa", "").target(MigrationVersion.fromVersion("9")).load().migrate();
        try (var connection = DriverManager.getConnection(url, "sa", ""); var sql = connection.createStatement()) {
            String audit = ", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, TRUE)";
            sql.executeUpdate("INSERT INTO schools (id, name, status, created_at, updated_at, active) VALUES (1, 'School', 'ACTIVE'" + audit);
            sql.executeUpdate("INSERT INTO programmes (id, code, name, duration_years, created_at, updated_at, active) VALUES (1, 'P', 'Programme', 2" + audit);
            sql.executeUpdate("INSERT INTO roles (id, name, created_at, updated_at, active) VALUES (100, 'STUDENT'" + audit);
            sql.executeUpdate("INSERT INTO users (id, username, password, role_id, created_at, updated_at, active) VALUES (1, 'student', 'fixture', 100" + audit);
            sql.executeUpdate("INSERT INTO students (id, first_name, surname, email, student_number, school_id, user_id, created_at, updated_at, active) "
                    + "VALUES (1, 'Ada', 'Moyo', 'ada@example.test', 'S1', 1, 1" + audit);
            for (int i = 1; i <= 2; i++) {
                int year = 2025 + i;
                sql.executeUpdate("INSERT INTO academic_years (id, name, start_date, end_date, created_at, updated_at, active) VALUES ("
                        + i + ", '" + year + "', DATE '" + year + "-01-01', DATE '" + year + "-12-31'" + audit);
                sql.executeUpdate("INSERT INTO classes (id, name, school_id, created_at, updated_at, active) VALUES (" + i + ", 'Class " + i + "', 1" + audit);
                sql.executeUpdate("INSERT INTO terms (id, name, term_number, start_date, end_date, academic_year_id, created_at, updated_at, active) VALUES ("
                        + i + ", 'Term 1', 1, DATE '" + year + "-01-01', DATE '" + year + "-04-30', " + i + audit);
                sql.executeUpdate("INSERT INTO student_enrollments (id, student_id, programme_id, academic_year_id, study_year, enrollment_date, status, created_at, updated_at, active) VALUES ("
                        + i + ", 1, 1, " + i + ", " + i + ", DATE '" + year + "-01-01', 'ENROLLED'" + audit);
                sql.executeUpdate("INSERT INTO student_class_placements (student_enrollment_id, term_id, school_class_id, class_representative, created_at, updated_at, active) VALUES ("
                        + i + ", " + i + ", " + i + ", TRUE" + audit);
            }
            sql.executeUpdate("INSERT INTO courses (id, code, name, created_at, updated_at, active) VALUES (1, 'C', 'Course'" + audit);
            sql.executeUpdate("INSERT INTO annual_exam_results (student_enrollment_id, course_id, mark, max_mark, status, created_at, updated_at, active) VALUES (1, 1, 70, 100, 'PASS'" + audit);
        }
        Flyway.configure().dataSource(url, "sa", "").load().migrate();
        try (var connection = DriverManager.getConnection(url, "sa", ""); var sql = connection.createStatement()) {
            try (var result = sql.executeQuery("SELECT COUNT(DISTINCT programme_enrollment_id), COUNT(*) FROM student_enrollments")) {
                assertTrue(result.next());
                assertEquals(1, result.getInt(1));
                assertEquals(2, result.getInt(2));
            }
            try (var result = sql.executeQuery("SELECT ends_on, representative_ends_on FROM class_assignments WHERE school_class_id = 1")) {
                assertTrue(result.next());
                assertEquals("2027-01-01", result.getString(1));
                assertEquals("2026-05-01", result.getString(2));
            }
            try (var result = sql.executeQuery("SELECT student_enrollment_id FROM annual_exam_results")) {
                assertTrue(result.next());
                assertEquals(1, result.getInt(1));
            }
            try (var result = sql.executeQuery("SELECT COUNT(*) FROM progression_decisions")) {
                assertTrue(result.next());
                assertEquals(0, result.getInt(1));
            }
        }
    }
}
