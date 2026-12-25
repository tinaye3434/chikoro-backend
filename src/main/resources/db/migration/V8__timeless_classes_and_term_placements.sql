-- D25: classes are reusable groups. Annual enrolment, term placement and term offering are
-- separate facts. This is a development-only migration: operational teaching rows are cleared
-- instead of guessing historical placements or offering terms.

DELETE FROM attendance_record;
DELETE FROM attendance_sessions;
DELETE FROM coursework_results;
DELETE FROM annual_exam_results;
DELETE FROM class_courses;
DELETE FROM student_enrollments;

ALTER TABLE classes DROP CONSTRAINT fk_class_start_year;
ALTER TABLE classes DROP CONSTRAINT fk_class_end_year;
ALTER TABLE classes DROP COLUMN start_academic_year_id;
ALTER TABLE classes DROP COLUMN end_academic_year_id;

ALTER TABLE student_enrollments DROP CONSTRAINT fk_enrollment_class;
ALTER TABLE student_enrollments DROP COLUMN school_class_id;
ALTER TABLE student_enrollments DROP COLUMN class_representative;
ALTER TABLE student_enrollments ADD COLUMN programme_id BIGINT NOT NULL DEFAULT 0;
ALTER TABLE student_enrollments ALTER COLUMN programme_id DROP DEFAULT;
ALTER TABLE student_enrollments
    ADD CONSTRAINT fk_enrollment_programme FOREIGN KEY (programme_id) REFERENCES programmes (id);

CREATE TABLE student_class_placements (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_enrollment_id BIGINT NOT NULL,
    term_id BIGINT NOT NULL,
    school_class_id BIGINT NOT NULL,
    class_representative BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_enrollment_term UNIQUE (student_enrollment_id, term_id),
    CONSTRAINT fk_placement_enrollment FOREIGN KEY (student_enrollment_id) REFERENCES student_enrollments (id),
    CONSTRAINT fk_placement_term FOREIGN KEY (term_id) REFERENCES terms (id),
    CONSTRAINT fk_placement_class FOREIGN KEY (school_class_id) REFERENCES classes (id)
);

ALTER TABLE class_courses ADD COLUMN term_id BIGINT NOT NULL DEFAULT 0;
ALTER TABLE class_courses ALTER COLUMN term_id DROP DEFAULT;
ALTER TABLE class_courses
    ADD CONSTRAINT fk_class_course_term FOREIGN KEY (term_id) REFERENCES terms (id);
ALTER TABLE class_courses
    ADD CONSTRAINT uk_class_term_course UNIQUE (school_class_id, term_id, course_id);
-- The replacement index must support fk_class_course_class before MariaDB drops the old key.
ALTER TABLE class_courses DROP CONSTRAINT uk_class_course;

ALTER TABLE attendance_sessions DROP CONSTRAINT fk_attendance_session_term;
ALTER TABLE attendance_sessions DROP COLUMN term_id;

ALTER TABLE coursework_results DROP CONSTRAINT fk_coursework_term;
ALTER TABLE coursework_results DROP CONSTRAINT uk_coursework_student_course_term;
ALTER TABLE coursework_results DROP COLUMN term_id;
ALTER TABLE coursework_results
    ADD CONSTRAINT uk_coursework_student_offering UNIQUE (student_id, class_course_id);

ALTER TABLE annual_exam_results DROP CONSTRAINT fk_annual_result_student;
ALTER TABLE annual_exam_results DROP CONSTRAINT fk_annual_result_class_course;
ALTER TABLE annual_exam_results DROP CONSTRAINT uk_annual_student_course;
ALTER TABLE annual_exam_results DROP COLUMN student_id;
ALTER TABLE annual_exam_results DROP COLUMN class_course_id;
ALTER TABLE annual_exam_results ADD COLUMN student_enrollment_id BIGINT NOT NULL DEFAULT 0;
ALTER TABLE annual_exam_results ADD COLUMN course_id BIGINT NOT NULL DEFAULT 0;
ALTER TABLE annual_exam_results ALTER COLUMN student_enrollment_id DROP DEFAULT;
ALTER TABLE annual_exam_results ALTER COLUMN course_id DROP DEFAULT;
ALTER TABLE annual_exam_results
    ADD CONSTRAINT fk_annual_result_enrollment FOREIGN KEY (student_enrollment_id) REFERENCES student_enrollments (id);
ALTER TABLE annual_exam_results
    ADD CONSTRAINT fk_annual_result_course FOREIGN KEY (course_id) REFERENCES courses (id);
ALTER TABLE annual_exam_results
    ADD CONSTRAINT uk_annual_enrollment_course UNIQUE (student_enrollment_id, course_id);
