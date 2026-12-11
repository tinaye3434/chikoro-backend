-- V2: the three-office model (decision D12).
--
-- Purely additive plus one role rename, so it upgrades an existing database that still holds data:
--   1. `zones` is the level between the national office and the schools it supervises.
--   2. A school belongs to a zone; a user belongs to a zone (the zonal office) or to a school
--      (everything below it). Both are nullable: the older rows were created before the model existed
--      and are scoped the first time an administrator edits them.
--   3. The old `ADMIN` role is the national office, so it is renamed rather than re-created — the
--      accounts that held it keep working and keep their id.

CREATE TABLE zones (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone_number VARCHAR(255),
    address VARCHAR(255),
    status ENUM('ACTIVE', 'INACTIVE') NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_zones_name UNIQUE (name)
);

ALTER TABLE schools ADD COLUMN zone_id BIGINT;
ALTER TABLE schools ADD CONSTRAINT fk_school_zone FOREIGN KEY (zone_id) REFERENCES zones (id);
CREATE INDEX idx_school_zone ON schools (zone_id);

ALTER TABLE users ADD COLUMN zone_id BIGINT;
ALTER TABLE users ADD COLUMN school_id BIGINT;
ALTER TABLE users ADD CONSTRAINT fk_users_zone FOREIGN KEY (zone_id) REFERENCES zones (id);
ALTER TABLE users ADD CONSTRAINT fk_users_school FOREIGN KEY (school_id) REFERENCES schools (id);
CREATE INDEX idx_users_zone ON users (zone_id);
CREATE INDEX idx_users_school ON users (school_id);

-- Renaming keeps every existing administrator's session subject valid; re-creating the row would not.
UPDATE roles SET name = 'NATIONAL_ADMIN' WHERE name = 'ADMIN';
