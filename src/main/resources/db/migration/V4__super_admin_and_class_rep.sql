-- V4: seven roles instead of six (decision D16) plus D17's class representative.
--
--   * `SUPER_ADMIN` is the break-glass administrator: it defines roles and accounts and may act in
--     every column of the writer matrix in SecurityConfig. It belongs to no zone and no school.
--   * `CLASS_REP` is a student who additionally fills the attendance register of the class year it
--     represents. Which year that is does not live in the role - `student_enrollments
--     .class_representative` says it, and at most one active enrolment per class year may carry it.
--   * `GUARDIAN` is retired. The role row is soft-deleted (never dropped: `users.role_id` references
--     it and a historical account must keep pointing at something) and the accounts that held it are
--     deactivated, because a guardian login has no screens left to show.
--
-- The inserts are unconditional because Flyway runs before RolesBootstrap: on a fresh database the table
-- is still empty here, and on an existing one only the six old names have ever been seeded. A duplicate
-- would fail loudly on `uk_roles_name`, which is the wanted answer rather than a silent skip.
INSERT INTO roles (name, created_at, updated_at, active)
VALUES ('SUPER_ADMIN', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6), TRUE);
INSERT INTO roles (name, created_at, updated_at, active)
VALUES ('CLASS_REP', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6), TRUE);

-- A guardian account cannot be granted anything any more, so it must not stay a way in.
UPDATE users
SET active = FALSE, updated_at = CURRENT_TIMESTAMP(6)
WHERE active = TRUE
  AND role_id IN (SELECT id FROM roles WHERE name = 'GUARDIAN');

UPDATE roles
SET active = FALSE, updated_at = CURRENT_TIMESTAMP(6)
WHERE name = 'GUARDIAN';

-- D17: the flag that makes one student of a class year its representative. The role alone cannot say
-- *which* register to fill, and every existing enrolment is simply not a representative.
ALTER TABLE student_enrollments
    ADD COLUMN class_representative BOOLEAN NOT NULL DEFAULT FALSE;