-- V5: one people table for campus staff (decision D20).
--
--   * `lecturers` only ever described teachers, but a campus also employs the school office, the
--     accountant, the librarian and the support staff, and every one of them needs the same profile (a
--     name, an email, a phone number and one sign-in account) in the same place. The table is renamed
--     rather than copied, so every existing row keeps its id, its `user_id` and every row that points at
--     it: `class_courses.lecturer_id` follows a rename on both MariaDB and H2 without being touched, and
--     the unique key `uk_lecturer_user` keeps its name (neither engine can rename a constraint).
--   * `type` says which job the row describes, and defaults to `LECTURER` - exactly what every row in the
--     table was before this migration, so an existing database needs no backfill and `validate` still
--     passes on a fresh one. Only a `LECTURER` row may be assigned to a class course
--     (`ClassCourseService`); the other types are profiles, not teaching qualifications.
--
-- Values are alphabetical, like every other enum column in V1.
ALTER TABLE lecturers RENAME TO staff;

ALTER TABLE staff
    ADD COLUMN type ENUM('ACCOUNTANT', 'ADMINISTRATOR', 'LECTURER', 'LIBRARIAN', 'SUPPORT')
    NOT NULL DEFAULT 'LECTURER';
