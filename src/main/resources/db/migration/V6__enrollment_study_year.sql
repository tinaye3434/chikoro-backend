-- V6: the study year belongs to the enrolment, not to the class year (decision D23).
--
-- A class-academic-year assumed every student in it was at the same level, but two students of one
-- class year can sit at different levels (a repeater, a transfer), and `uk_class_study_year` even
-- forbade a class from appearing twice for the same level. The level therefore moves down to the
-- row that is per student: `student_enrollments.study_year`. `class_academic_years` stays the anchor
-- every offering, session, result and billing row hangs off; it just stops carrying a level.
--
-- The backfill is lossless: every existing enrolment inherits the level of its class-year row. The
-- column is added with a temporary default so `NOT NULL` holds while the backfill runs, then the
-- default is dropped so a future insert must name the level (`StudentEnrollmentRequest` requires it).

ALTER TABLE student_enrollments ADD COLUMN study_year INTEGER NOT NULL DEFAULT 1;

UPDATE student_enrollments
SET study_year = (SELECT class_year.study_year
                  FROM class_academic_years class_year
                  WHERE class_year.id = student_enrollments.class_academic_year_id);

ALTER TABLE student_enrollments ALTER COLUMN study_year DROP DEFAULT;

ALTER TABLE student_enrollments
    ADD CONSTRAINT ck_student_enrollment_study_year CHECK (study_year >= 1);

ALTER TABLE class_academic_years DROP CONSTRAINT uk_class_study_year;

ALTER TABLE class_academic_years DROP COLUMN study_year;
