-- V3: the calendar and the price list are national (decision D13).
--
-- The school year and the fee schedule are the same for every school, so both stop carrying a
-- `school_id`: `academic_years.name` becomes unique on its own and `fee_structure` keeps one amount
-- per `(fee_type_id, currency)`. Their writes move to the national office with the rest of the
-- catalogue (see `SecurityConfig`, the lists did not change - both were already there).
--
-- The rows created while the tables were per school have to be merged first, because the new unique
-- keys refuse duplicates. The rule is deterministic and is documented in
-- `specs/21-database-and-migrations.md`:
--   * academic years merge **by name**, keeping the oldest row (lowest id);
--   * fee structures merge by `(fee_type_id, currency)`, keeping the most recently updated row
--     (highest id on a tie);
--   * a losing row whose children would collide with the survivor's (a term number the survivor
--     already has, a class already linked to the surviving year) is dropped together with those
--     children - there is no way to keep both halves of a duplicate - while an invoice that pointed
--     at a dropped term is moved to the surviving term with the same number, so money is never lost.
--
-- The merge only has work to do on a database that predates this migration; a fresh one (the H2 test
-- database included) skips straight to the DDL at the bottom.

-- 1. Which academic year survives per name (oldest row wins).
CREATE TABLE academic_year_merge (
    from_id BIGINT NOT NULL PRIMARY KEY,
    to_id BIGINT NOT NULL
);
INSERT INTO academic_year_merge (from_id, to_id)
SELECT year_row.id, keeper.to_id
FROM academic_years year_row
JOIN (SELECT name, MIN(id) AS to_id FROM academic_years GROUP BY name) keeper
    ON keeper.name = year_row.name
WHERE year_row.id <> keeper.to_id;

-- 2. Terms of a losing year whose number the survivor already has, and the survivor's own term.
CREATE TABLE term_collision (
    from_id BIGINT NOT NULL PRIMARY KEY,
    to_id BIGINT NOT NULL
);
INSERT INTO term_collision (from_id, to_id)
SELECT losing.id, keeping.id
FROM terms losing
JOIN academic_year_merge merge ON merge.from_id = losing.academic_year_id
JOIN terms keeping
    ON keeping.academic_year_id = merge.to_id
   AND keeping.term_number = losing.term_number;

-- 3. Terms of a losing year that have no counterpart: they move to the surviving year.
CREATE TABLE term_target (
    from_id BIGINT NOT NULL PRIMARY KEY,
    to_id BIGINT NOT NULL
);
INSERT INTO term_target (from_id, to_id)
SELECT term_row.id, merge.to_id
FROM terms term_row
JOIN academic_year_merge merge ON merge.from_id = term_row.academic_year_id
WHERE term_row.id NOT IN (SELECT from_id FROM term_collision);

-- 4. Class-year links of a losing year whose class is already linked to the surviving year.
CREATE TABLE class_year_collision (
    id BIGINT NOT NULL PRIMARY KEY
);
INSERT INTO class_year_collision (id)
SELECT losing.id
FROM class_academic_years losing
JOIN academic_year_merge merge ON merge.from_id = losing.academic_year_id
WHERE EXISTS (
    SELECT 1
    FROM class_academic_years keeping
    WHERE keeping.class_id = losing.class_id
      AND keeping.academic_year_id = merge.to_id);

-- 5. Class-year links of a losing year that survive: they move to the surviving year.
CREATE TABLE class_year_target (
    from_id BIGINT NOT NULL PRIMARY KEY,
    to_id BIGINT NOT NULL
);
INSERT INTO class_year_target (from_id, to_id)
SELECT link.id, merge.to_id
FROM class_academic_years link
JOIN academic_year_merge merge ON merge.from_id = link.academic_year_id
WHERE link.id NOT IN (SELECT id FROM class_year_collision);

-- Money outlives the calendar row: an invoice on a colliding term follows the surviving term.
UPDATE invoices
SET term_id = (SELECT collision.to_id FROM term_collision collision
               WHERE collision.from_id = invoices.term_id)
WHERE term_id IN (SELECT from_id FROM term_collision);

-- Attendance and coursework of a dropped term have no counterpart: they go with it.
DELETE FROM attendance_record
WHERE attendance_session_id IN (
    SELECT session_row.id
    FROM attendance_sessions session_row
    WHERE session_row.term_id IN (SELECT from_id FROM term_collision));

DELETE FROM attendance_sessions
WHERE term_id IN (SELECT from_id FROM term_collision);

DELETE FROM coursework_results
WHERE term_id IN (SELECT from_id FROM term_collision);

-- A colliding class-year link takes its roster and its results with it, children first.
DELETE FROM attendance_record
WHERE attendance_session_id IN (
    SELECT session_row.id
    FROM attendance_sessions session_row
    JOIN class_courses course_row ON course_row.id = session_row.class_course_id
    WHERE course_row.class_academic_year_id IN (SELECT id FROM class_year_collision));

DELETE FROM attendance_sessions
WHERE class_course_id IN (
    SELECT course_row.id
    FROM class_courses course_row
    WHERE course_row.class_academic_year_id IN (SELECT id FROM class_year_collision));

DELETE FROM coursework_results
WHERE class_course_id IN (
    SELECT course_row.id
    FROM class_courses course_row
    WHERE course_row.class_academic_year_id IN (SELECT id FROM class_year_collision));

DELETE FROM annual_exam_results
WHERE class_course_id IN (
    SELECT course_row.id
    FROM class_courses course_row
    WHERE course_row.class_academic_year_id IN (SELECT id FROM class_year_collision));

DELETE FROM student_enrollments
WHERE class_academic_year_id IN (SELECT id FROM class_year_collision);

DELETE FROM class_courses
WHERE class_academic_year_id IN (SELECT id FROM class_year_collision);

DELETE FROM class_academic_years
WHERE id IN (SELECT id FROM class_year_collision);

-- Everything that survives moves to the surviving year.
UPDATE terms
SET academic_year_id = (SELECT target.to_id FROM term_target target WHERE target.from_id = terms.id)
WHERE id IN (SELECT from_id FROM term_target);

UPDATE class_academic_years
SET academic_year_id = (SELECT target.to_id FROM class_year_target target
                        WHERE target.from_id = class_academic_years.id)
WHERE id IN (SELECT from_id FROM class_year_target);

UPDATE classes
SET start_academic_year_id = (SELECT merge.to_id FROM academic_year_merge merge
                              WHERE merge.from_id = classes.start_academic_year_id)
WHERE start_academic_year_id IN (SELECT from_id FROM academic_year_merge);

UPDATE classes
SET end_academic_year_id = (SELECT merge.to_id FROM academic_year_merge merge
                            WHERE merge.from_id = classes.end_academic_year_id)
WHERE end_academic_year_id IN (SELECT from_id FROM academic_year_merge);

DELETE FROM terms WHERE id IN (SELECT from_id FROM term_collision);

DELETE FROM academic_years WHERE id IN (SELECT from_id FROM academic_year_merge);

DROP TABLE term_collision;
DROP TABLE term_target;
DROP TABLE class_year_collision;
DROP TABLE class_year_target;
DROP TABLE academic_year_merge;

-- The price list: every row that has a newer sibling for the same fee type and currency loses.
CREATE TABLE fee_structure_merge (
    id BIGINT NOT NULL PRIMARY KEY
);
INSERT INTO fee_structure_merge (id)
SELECT older.id
FROM fee_structure older
JOIN fee_structure newer
    ON newer.fee_type_id = older.fee_type_id
   AND newer.currency = older.currency
   AND (newer.updated_at > older.updated_at
        OR (newer.updated_at = older.updated_at AND newer.id > older.id));

DELETE FROM fee_structure WHERE id IN (SELECT id FROM fee_structure_merge);

DROP TABLE fee_structure_merge;

-- Now the shape: no school column, and uniqueness on what the national data actually is.
ALTER TABLE academic_years DROP CONSTRAINT uk_academic_year_school_name;
ALTER TABLE academic_years DROP CONSTRAINT fk_academic_year_school;
ALTER TABLE academic_years DROP COLUMN school_id;
ALTER TABLE academic_years ADD CONSTRAINT uk_academic_year_name UNIQUE (name);

-- Order matters on MariaDB: a foreign key needs an index, and `uk_fee_structure_school_type_currency` is
-- the only one `fk_fee_structure_type` can use. The `school_id` key therefore goes first, and the
-- replacement key is created before the old one is dropped.
ALTER TABLE fee_structure DROP CONSTRAINT fk_fee_structure_school;
ALTER TABLE fee_structure ADD CONSTRAINT uk_fee_structure_type_currency UNIQUE (fee_type_id, currency);
ALTER TABLE fee_structure DROP CONSTRAINT uk_fee_structure_school_type_currency;
ALTER TABLE fee_structure DROP COLUMN school_id;
