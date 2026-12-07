# Playbook — change the schema

Reference material: `../21-database-and-migrations.md`.
Hard constraint: Flyway owns the schema, `ddl-auto=validate`, and `mvn -B test` replays every
migration on H2 `MODE=MariaDB`.

## 0. Decide the shape of the change

| Change | Approach |
| --- | --- |
| New table | One `CREATE TABLE` migration (audit columns + `uk_`/`idx_`/`fk_`), new entity, new repository |
| New nullable column | One `ALTER TABLE … ADD COLUMN … NULL` migration |
| New required column | Two migrations (add nullable → backfill → tighten), each re-runnable in order |
| Rename column | Add new + copy + drop old (never a bare `RENAME` on a column other code still reads) |
| Change a type / widen | `ALTER TABLE … MODIFY COLUMN …` with a value that H2 also accepts |
| New enum value | `ALTER TABLE` only if the column is a MariaDB `ENUM(...)`; update the Java enum too |
| Drop something | Last step only: stop using it in the entity first, then drop in a later migration |

## 1. Write the migration

`src/main/resources/db/migration/V<n>__<snake_case_description>.sql`, with `n` = highest existing
number + 1 (`V1__initial_schema.sql` is frozen; the next one is `V2__…`).

- Keep it valid in MariaDB **and** H2 `MODE=MariaDB`: plain `CREATE TABLE`/`ALTER TABLE`,
  `TIMESTAMP(6)`, `TINYINT(1)`, `DECIMAL(38,2)`, no MariaDB-only functions in `DEFAULT`.
- Every table has `created_at TIMESTAMP(6) NOT NULL`, `updated_at TIMESTAMP(6) NOT NULL`,
  `active TINYINT(1) NOT NULL DEFAULT 1`.
- Name constraints: `uk_<table>_<cols>`, `idx_<table>_<col>`, `fk_<table>_<ref>`.
- Backfills use portable SQL (`UPDATE … SET col = 0 WHERE col IS NULL`).
- Never put `DROP DATABASE`, `TRUNCATE` or data seeding for production rows in a migration.

## 2. Change the entity in the same commit

`entity/X.java` must match exactly: column name, nullability, type, enum values, FK direction.
Hibernate `validate` fails the *next* startup (and `mvn -B test`) if they disagree — that failure is
the feature, not an obstacle.

## 3. Change the code that used the old shape

`dto/XRequest.java`, `EntityMapper`, the service rules, and the frontend halves listed in
`../31-frontend-backend-sync.md` §A. Update `../11-resource-fields.md` too.

## 4. Verify

```bash
mvn -B test          # replays V1..Vn on H2 + validate + workflow tests
mvn spring-boot:run  # MariaDB: "Migrating schema ... to version n" then validate
```

If MariaDB still has a stale column, the app fails `validate` — that is expected; fix the entity or
add the missing migration, never `ddl-auto=update`.

## 5. When the local DB is out of sync

| Symptom | Fix |
| --- | --- |
| "Found non-empty schema(s) but no schema history table" | Reset (drop + recreate `utf8mb4_unicode_ci`) or baseline once — see `../21-database-and-migrations.md` |
| "Migration checksum mismatch for version 1" | Someone edited `V1`. Restore `V1` byte-for-byte, then `flyway repair` if the history row already changed |
| "Schema validation: missing column/table" | You added an entity field without a migration (or the migration did not run) |
| "Table already exists" on first boot | The database was created outside Flyway — reset or baseline |

## 6. Specs

- `../21-database-and-migrations.md`: table/column conventions and the table list if you added one.
- `../11-resource-fields.md` / `../10-api-contract.md`: if the shape or an enum surfaced in the API.
- `../00-domain-and-scope.md`: only if a business rule changed.

## Never

- Edit or renumber an already-applied migration.
- Run `flyway clean` against a database you care about.
- Switch `ddl-auto` to `update`/`create` "temporarily".
- Add a column with `NOT NULL` and no default to a table that already has rows.
