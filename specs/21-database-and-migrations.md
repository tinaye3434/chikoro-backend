# 21 — Database and migrations

Last verified: 2026-12-07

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
| Indexes | Unique constraints are `CONSTRAINT uk_<table>_<cols>` (22 today), foreign keys are `CONSTRAINT fk_<table>_<ref>` (36 today). No plain `idx_…` index exists yet — if you need one, name it `idx_<table>_<col>`. |
| FKs | Named explicitly and **without any `ON DELETE` clause**: nothing cascades, because rows are soft-deleted instead. |

22 tables exist today: `schools`, `roles`, `users`, `academic_years`, `terms`, `programmes`,
`courses`, `classes`, `class_academic_years`, `lecturers`, `students`, `student_enrollments`,
`class_courses`, `attendance_sessions`, `attendance_record`, `coursework_results`,
`annual_exam_results`, `fee_types`, `fee_structure`, `invoices`, `invoice_items`, `payments`.
Hibernate `validate` is the check that entities and the schema agree — no entity is added without a
matching table.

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

## Local reset checklist

1. `mvn -B test` still green (H2 path).
2. Drop/recreate the schema (above) **or** baseline.
3. `mvn spring-boot:run` → expect `Successfully applied 1 migration` (or "Schema is up to date").
4. Harmless noise to ignore: Flyway "MariaDB 12.x is newer than this version of Flyway and is not
   yet supported" and `Unknown system variable 'WSREP_ON'`.
