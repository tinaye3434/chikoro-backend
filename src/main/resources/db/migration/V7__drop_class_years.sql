-- V7: drop the class-academic-year concept (decision D24).
--
-- `class_academic_years` tied a class to one academic year and everything hung off that row:
-- enrolments pointed at it, and course offerings were per class year. A class is a static catalogue
-- row now - it already carries the range it runs (`start_academic_year_id`/`end_academic_year_id`) and
-- its programme - so the year belongs on the rows that need it:
--   * `student_enrollments` names the class (`school_class_id`) and the year `academic_year_id`, next
--     to the per-student `study_year` V6 moved down here;
--   * `class_courses` names the class only, so one course is taught once to a class whatever the year.
--
-- Two rows can collide after the collapse, because V1's unique keys were wider:
--   * one student could hold two enrolments in the same academic year (two class years of the same
--     year); the loser is dropped, preferring the class representative, then the active row, then the
--     lowest id. An enrolment has no children, so nothing hangs off it.
--   * one class could offer the same course in two class years; the losing offering is dropped with
--     its children (attendance records, sessions, coursework and annual results) - the deterministic
--     rule V3 follows for a duplicate: there is no way to keep both halves.
--
-- Written the V6 way so H2 `MODE=MariaDB` and MariaDB agree: add with a temporary default, backfill
-- from the class-year row, drop the default after the dedupe, then drop the old key and column and
-- add the new ones. The new keys are added after the old foreign keys are gone.

ALTER TABLE student_enrollments ADD COLUMN school_class_id BIGINT NOT NULL DEFAULT 0;
ALTER TABLE student_enrollments ADD COLUMN academic_year_id BIGINT NOT NULL DEFAULT 0;

UPDATE student_enrollments
SET school_class_id = (SELECT class_year.class_id
                       FROM class_academic_years class_year
                       WHERE class_year.id = student_enrollments.class_academic_year_id),
    academic_year_id = (SELECT class_year.academic_year_id
                        FROM class_academic_years class_year
                        WHERE class_year.id = student_enrollments.class_academic_year_id);

CREATE TABLE enrollment_rank AS
SELECT enrollment.id AS id,
       ROW_NUMBER() OVER (PARTITION BY enrollment.student_id, enrollment.academic_year_id
                          ORDER BY enrollment.class_representative DESC,
                                   enrollment.active DESC,
                                   enrollment.id ASC) AS duplicate_rank
FROM student_enrollments enrollment;

DELETE FROM student_enrollments
WHERE id IN (SELECT id FROM enrollment_rank WHERE duplicate_rank > 1);

DROP TABLE enrollment_rank;

ALTER TABLE student_enrollments ALTER COLUMN school_class_id DROP DEFAULT;
ALTER TABLE student_enrollments ALTER COLUMN academic_year_id DROP DEFAULT;

ALTER TABLE student_enrollments DROP CONSTRAINT fk_enrollment_class_year;
ALTER TABLE student_enrollments DROP CONSTRAINT uk_student_class_year;
ALTER TABLE student_enrollments DROP COLUMN class_academic_year_id;
ALTER TABLE student_enrollments
    ADD CONSTRAINT fk_enrollment_class FOREIGN KEY (school_class_id) REFERENCES classes (id);
ALTER TABLE student_enrollments
    ADD CONSTRAINT fk_enrollment_academic_year FOREIGN KEY (academic_year_id) REFERENCES academic_years (id);
ALTER TABLE student_enrollments
    ADD CONSTRAINT uk_student_academic_year UNIQUE (student_id, academic_year_id);

ALTER TABLE class_courses ADD COLUMN school_class_id BIGINT NOT NULL DEFAULT 0;

UPDATE class_courses
SET school_class_id = (SELECT class_year.class_id
                       FROM class_academic_years class_year
                       WHERE class_year.id = class_courses.class_academic_year_id);

CREATE TABLE class_course_duplicate AS
SELECT offering.id AS duplicate_id
FROM class_courses offering
WHERE offering.id > (SELECT MIN(kept.id)
                     FROM class_courses kept
                     WHERE kept.school_class_id = offering.school_class_id
                       AND kept.course_id = offering.course_id);

DELETE FROM attendance_record
WHERE attendance_session_id IN (SELECT session.id
                                FROM attendance_sessions session
                                WHERE session.class_course_id IN
                                      (SELECT duplicate_id FROM class_course_duplicate));

DELETE FROM attendance_sessions
WHERE class_course_id IN (SELECT duplicate_id FROM class_course_duplicate);

DELETE FROM coursework_results
WHERE class_course_id IN (SELECT duplicate_id FROM class_course_duplicate);

DELETE FROM annual_exam_results
WHERE class_course_id IN (SELECT duplicate_id FROM class_course_duplicate);

DELETE FROM class_courses
WHERE id IN (SELECT duplicate_id FROM class_course_duplicate);

DROP TABLE class_course_duplicate;

ALTER TABLE class_courses ALTER COLUMN school_class_id DROP DEFAULT;

-- Order matters on MariaDB (the V3 lesson): `uk_class_year_course` is the index
-- `fk_class_course_class_year` leans on, so the foreign key goes first.
ALTER TABLE class_courses DROP CONSTRAINT fk_class_course_class_year;
ALTER TABLE class_courses DROP CONSTRAINT uk_class_year_course;
ALTER TABLE class_courses DROP COLUMN class_academic_year_id;
ALTER TABLE class_courses
    ADD CONSTRAINT fk_class_course_class FOREIGN KEY (school_class_id) REFERENCES classes (id);
ALTER TABLE class_courses
    ADD CONSTRAINT uk_class_course UNIQUE (school_class_id, course_id);

DROP TABLE class_academic_years;
