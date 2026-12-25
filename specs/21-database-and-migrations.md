# 21 — Database and migrations

Last verified: 2026-12-26

## Runtime configuration

`src/main/resources/application.properties`:

```
spring.datasource.url=jdbc:mariadb://localhost:3306/school_management_system?createDatabaseIfNotExist=true
spring.datasource.username=root
spring.datasource.password=
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.open-in-view=false
spring.flyway.enabled=true
```

`src/test/resources/application.properties` runs the **same migrations** on
`jdbc:h2:mem:school_management_test;MODE=MariaDB;...` with `ddl-auto=validate`.

Consequences you must respect:

1. `ddl-auto=validate` means Hibernate will refuse to start if an entity does not match the
   migrated schema. Never "fix" a startup error by switching to `update`/`create`.
2. Every migration must be valid in **both** MariaDB 12.x and H2 `MODE=MariaDB`, because
   `mvn -B test` replays them on H2. Avoid vendor-only DDL.
3. `createDatabaseIfNotExist=true` only creates an *empty* database. A database that already has
   tables but no `flyway_schema_history` makes Flyway abort — see "Recovery" below.

## Schema conventions (as used in `V1__initial_schema.sql`)

| Item | Convention |
| --- | --- |
| Table names | `snake_case`. Mostly plural (`schools`, `students`, `class_courses`), but `attendance_record`, `fee_structure` are singular — follow the existing name when referencing them, don't rename. |
| Primary key | `id BIGINT AUTO_INCREMENT PRIMARY KEY` (entities use `Long`) |
| Audit columns | `created_at`/`updated_at` `TIMESTAMP(6) NOT NULL`, `active TINYINT(1) NOT NULL DEFAULT 1` — every table has them (inherited from `BaseEntity`) |
| Money / marks | `DECIMAL(38,2)` mapped to `BigDecimal`; never `FLOAT`/`DOUBLE` |
| Enums | MariaDB `ENUM('A','B')` whose values match the Java enum constants exactly. Values are listed **alphabetically** in the migration, so DB-level `ORDER BY status` does not follow the Java declaration order. |
| Indexes | Unique constraints are `CONSTRAINT uk_<table>_<cols>`, foreign keys `CONSTRAINT fk_<table>_<ref>`, search indexes `idx_<table>_<col>` (V2 added `idx_school_zone`, `idx_users_zone`, `idx_users_school`). |
| FKs | Named explicitly and **without any `ON DELETE` clause**: nothing cascades, because rows are soft-deleted instead. |

22 tables exist today: `zones`, `schools`, `roles`, `users`, `academic_years`, `terms`, `programmes`,
`courses`, `classes`, `staff`, `students`, `student_enrollments`,
`class_courses`, `attendance_sessions`, `attendance_record`, `coursework_results`,
`annual_exam_results`, `fee_types`, `fee_structure`, `invoices`, `invoice_items`, `payments`.
(`class_academic_years` existed from `V1` until `V7` dropped it, decision D24.)
Hibernate `validate` is the check that entities and the schema agree — no entity is added without a
matching table.

`V2__zones_and_user_scope.sql` (decision D12) added the `zones` table, the nullable
`schools.zone_id`, `users.zone_id` and `users.school_id`, and renamed the old `ADMIN` role to
`NATIONAL_ADMIN` (`UPDATE roles SET name = 'NATIONAL_ADMIN' WHERE name = 'ADMIN'`) — a rename rather
than a new row, so the accounts that held it keep their id and their live sessions. It is otherwise
additive, so it upgrades a database that already holds data; the two scope columns stay nullable
because the rows that predate the model are scoped when an administrator next edits them.

`V3__national_calendar_and_price_list.sql` (decision D13) makes the calendar and the price list
national: `academic_years` and `fee_structure` lose `school_id`, `academic_years` gains
`uk_academic_year_name` (the `(school_id, name)` key goes) and `fee_structure` gains
`uk_fee_structure_type_currency`. It is the one migration that **merges rows** rather than only
changing shape, because the new unique keys refuse the per-school duplicates it inherits. The rule is
deterministic, and a fresh database (the H2 one included) skips straight to the DDL:

1. Academic years merge **by name**, keeping the oldest row (lowest `id`).
2. A term of a losing year whose `term_number` the survivor already has, and a `class_academic_years`
   row whose `(class_id, academic_year)` the survivor already has, are **dropped with their children**
   (attendance records, sessions, coursework and annual results, enrolments, class-courses) — there is
   no way to keep both halves of a duplicate.
3. Everything else is **repointed** to the surviving year (`terms`, `class_academic_years`,
   `classes.start_academic_year_id`/`end_academic_year_id`), and an invoice on a dropped term moves to
   the surviving term with the same number, so money is never lost.
4. Fee structures merge by `(fee_type_id, currency)`, keeping the most recently updated row (highest
   `id` on a tie).

The merge runs over temporary `*_merge`/`*_target`/`*_collision` tables and uses only `INSERT … SELECT`
and `DELETE … WHERE … IN (SELECT …)`, because MariaDB and H2 agree on those and disagree on
multi-table `DELETE`/`UPDATE`. That data is demo data today (the local database is disposable), so
dropping a losing branch is acceptable; a production merge would have to report conflicts instead.

`V4__super_admin_and_class_rep.sql` (decisions D16 and D17) finishes the role model: it inserts the two
new `roles` rows (`SUPER_ADMIN`, `CLASS_REP`), soft-deletes the `GUARDIAN` role and deactivates the
accounts that held it, and adds `student_enrollments.class_representative` (`BOOLEAN NOT NULL DEFAULT
FALSE`, so every existing enrolment is simply not a representative). The role row is never dropped: it
is reference data that `users.role_id` points at, and a historical account must keep pointing at
something. The inserts carry no guard because Flyway runs before `RolesBootstrap`: on a fresh database the
table is empty here, and on an existing one only the six old names were ever seeded — a duplicate would
fail loudly on `uk_roles_name`, which is the wanted answer. "one representative per class and academic
year" (per class year, as the data then read) is a service rule (`StudentEnrollmentService`), not an
index: neither MariaDB nor H2 can express "at most one
`TRUE` per group" without a trigger.One MariaDB rule that H2 does not enforce, and that `V3` had to be written around: **a foreign key
needs an index**. `uk_fee_structure_school_type_currency` was the only index `fk_fee_structure_type`
could use, so dropping it first failed with `1553 Cannot drop index … needed in a foreign key
constraint`. The migration therefore drops the `school_id` foreign key, creates
`uk_fee_structure_type_currency`, and only then drops the old key and the column. Check that order
whenever a migration replaces a key an FK leans on.

`V5__staff_and_staff_type.sql` (decision D20) turns `lecturers` into `staff`: `ALTER TABLE lecturers
RENAME TO staff` plus `type ENUM('ACCOUNTANT','ADMINISTRATOR','LECTURER','LIBRARIAN','SUPPORT') NOT NULL
DEFAULT 'LECTURER'`. The rename (not a copy) is what keeps every id, every `user_id` and every
`class_courses.lecturer_id` row pointing where it did — a rename carries the foreign keys on both
MariaDB and H2, so that column and its constraint keep their names. Neither engine can rename a
constraint, so `uk_lecturer_user` stays as it is; `validate` does not care about names, only about the
mapping the entity declares. The `DEFAULT 'LECTURER'` is the backfill: it is exactly what every existing
row was, and it is also why an ordinary create can still omit nothing (the API requires `type`).

`V6__enrollment_study_year.sql` (decision D23) moves the study year from the class year down to each
enrolment, because two students of one class year can sit at different levels (a repeater, a transfer):
`class_academic_years.study_year` and its `uk_class_study_year` (one level per class) go,
`student_enrollments.study_year` arrives. It is a two-step add in one file, the pattern rule 4 of the
migration policy asks for: `ADD COLUMN study_year INTEGER NOT NULL DEFAULT 1`, then
`UPDATE … SET study_year = (SELECT study_year FROM class_academic_years WHERE id = class_academic_year_id)`
backfills every existing enrolment losslessly (the class year was the only place a level lived), then
`ALTER TABLE student_enrollments ALTER COLUMN study_year DROP DEFAULT` removes the temporary default so a
future insert must name the level, and `ADD CONSTRAINT ck_student_enrollment_study_year CHECK (study_year >= 1)`
carries the `@Min(1)` rule into the schema. `ALTER COLUMN … DROP DEFAULT` is one of the few DDL
statements MariaDB and H2 `MODE=MariaDB` both accept; `MigrationStudyYearTests` seeds a V5 database,
migrates it to `V6` and proves the backfill, the dropped default and the check (`V7` drops the table
altogether, so the two later migration tests target `V6`).

`V7__drop_class_years.sql` (decision D24) retires `class_academic_years`: a class is a static catalogue
row (it already runs from `start_academic_year_id` to `end_academic_year_id`), so

1. `student_enrollments` gains `school_class_id` and `academic_year_id`, backfilled from its class-year
   row, with the old columns and `uk_student_class_year`/`fk_enrollment_class_year` dropped and
   `fk_enrollment_class`, `fk_enrollment_academic_year` and `uk_student_academic_year (student_id,
   academic_year_id)` added. Two enrolments of one student in one academic year collapse to one — the
   class representative row wins, then the active row, then the lowest id (the V3 merge rule); an
   enrolment has no children, so nothing hangs off the dropped row.
2. `class_courses` gains `school_class_id`, backfilled the same way, with `uk_class_course (school_class_id,
   course_id)` instead of `uk_class_year_course`. A class that offered the same course in two class years
   keeps the oldest offering; the losing one is **dropped with its children** (attendance records,
   sessions, coursework and annual results) — the deterministic rule V3 follows, because there is no way
   to keep both halves of a duplicate.
3. The table goes with its own keys (`DROP TABLE class_academic_years`).

The columns are added `NOT NULL DEFAULT 0`, backfilled, deduplicated, and then `ALTER COLUMN … DROP
DEFAULT` (the V6 pattern) so `validate` passes and a future insert must name them; the old keys go
foreign-key-first (`fk_enrollment_class_year` before `uk_student_class_year`,
`fk_class_course_class_year` before `uk_class_year_course`) because MariaDB refuses to drop an index an
FK leans on — the V3 "1553" lesson, met again on the live database the first time `V7` ran. `MigrationDropClassYearsTests`
seeds a `V6` database with a duplicate enrolment (a representative and a non-representative row), a
soft-deleted twin and a duplicate offering with its attendance and results, then migrates to `V7` and
proves the backfill, the two collapse rules, the dropped table and columns, and that
`uk_student_academic_year` and `uk_class_course` refuse repeats.

`V8__timeless_classes_and_term_placements.sql` (decision D25) makes classes reusable rather than
cohorts. It drops their start/end academic-year columns; annual enrolments retain student, programme,
academic year and study year; `student_class_placements` assigns one class per enrolment and term;
and course offerings gain `term_id` with unique `(school_class_id, term_id, course_id)`. Attendance
sessions and coursework derive their term from the offering. Annual results reference the annual
enrolment and course. The application is still development-only, so V8 clears existing teaching,
result, offering and enrolment rows rather than inventing historical placements or offering terms.
V8 adds `uk_class_term_course` before dropping `uk_class_course` so MariaDB always has an index
starting with `school_class_id` to support `fk_class_course_class`.

`V9__programme_neutral_classes.sql` (decision D26) drops `classes.programme_id` and its foreign key.
Programme remains on each annual student enrolment; a term placement checks that the class and student
belong to the same school and that the term belongs to the enrolment's academic year. Classes may
contain students from multiple programmes, and every course offered to a class in a term is available
to all students placed there.

## Migration policy

1. `V1__initial_schema.sql` is **frozen**. Editing it changes its checksum and every existing
   database fails validation with "Migration checksum mismatch".
2. Any change is a new file: `V2__add_transport_route.sql`, `V3__...`. Description after `__`
   is snake_case, imperative.
3. One logical change per migration. Migrations run once, so do not add `IF NOT EXISTS`/guard
   clauses to paper over a database you already migrated by hand — reset it instead.
4. A new column that maps to a non-null entity field needs a default or a two-step migration
   (add nullable → backfill → tighten), because `validate` runs right after migration.
5. Never add `spring.flyway.clean-disabled=false` or run `flyway clean` against a real database.
6. Tests are the gate: `mvn -B test` must pass, since it replays all migrations on H2.

## Recovery: "Found non-empty schema(s) but no schema history table"

This means the database was created outside Flyway (historically `ddl-auto=update`) or Flyway
history was dropped. Choose one:

**A. Reset (safe when the data is disposable).** Verify the tables are empty, then drop and
recreate the schema with the right charset, and restart:

```sql
DROP DATABASE school_management_system;
CREATE DATABASE school_management_system
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Flyway then creates `flyway_schema_history` and applies `V1` on the next boot.

**B. Baseline the existing schema** (only if the tables really match `V1`):

```
spring.flyway.baseline-on-migrate=true
spring.flyway.baseline-version=1
```

`baseline-version=0` is **not** a fix — it makes Flyway try to apply `V1` on top of existing
tables. Remove the baseline settings again after the first successful start.

If a migration was applied and then edited, the fix is `flyway repair` (+ a new migration), never
editing history rows by hand.

## Enrollment and invoice migrations

V10 separates `programme_enrollments` from the existing annual `student_enrollments` rows and
backfills `class_assignments` from known term placements. Annual row IDs and their exam links survive.
Known class changes become dated intervals, and ambiguous active histories require reconciliation.
V11 records automatic progression outcomes and their required course sets. Migration leaves existing
marks as history and performs no promotions or graduations.

V12 adds a positive, non-null quantity to invoice items and defaults existing rows to one.
The stored item amount serves as the unit price. The migration leaves recorded totals and payments intact.

## Local reset checklist

1. `mvn -B test` still green (H2 path).
2. Drop/recreate the schema (above) **or** baseline.
3. `mvn spring-boot:run` → expect `Successfully applied 1 migration` (or "Schema is up to date").
4. Harmless noise to ignore: Flyway "MariaDB 12.x is newer than this version of Flyway and is not
   yet supported" and `Unknown system variable 'WSREP_ON'`.
