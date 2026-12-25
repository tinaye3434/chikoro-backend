-- Preserve annual row IDs and their references while separating the programme lifecycle.
CREATE TABLE programme_enrollments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    programme_id BIGINT NOT NULL,
    previous_enrollment_id BIGINT,
    status ENUM('COMPLETED', 'DEFERRED', 'ENROLLED', 'WITHDRAWN') NOT NULL,
    ended_on DATE,
    reconciliation_required BOOLEAN NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    FOREIGN KEY (student_id) REFERENCES students(id),
    FOREIGN KEY (programme_id) REFERENCES programmes(id),
    FOREIGN KEY (previous_enrollment_id) REFERENCES programme_enrollments(id)
);

ALTER TABLE student_enrollments ADD COLUMN programme_enrollment_id BIGINT;
ALTER TABLE student_enrollments MODIFY COLUMN status ENUM('COMPLETED', 'DEFERRED', 'ENROLLED', 'WITHDRAWN') NOT NULL;
CREATE TABLE enrollment_migration_map (annual_id BIGINT PRIMARY KEY, parent_id BIGINT NOT NULL);

INSERT INTO enrollment_migration_map (annual_id, parent_id)
SELECT id, MIN(id) OVER (PARTITION BY student_id, episode)
FROM (
    SELECT id, student_id,
           SUM(CASE WHEN previous_programme = programme_id AND previous_status <> 'WITHDRAWN'
                         AND previous_active = TRUE AND active = TRUE AND previous_position + 1 = year_position
                    THEN 0 ELSE 1 END) OVER (PARTITION BY student_id ORDER BY year_position, id) AS episode
    FROM (
        SELECT e.id, e.student_id, e.programme_id, e.active, y.year_position,
               LAG(e.programme_id) OVER (PARTITION BY e.student_id ORDER BY y.year_position, e.id) AS previous_programme,
               LAG(e.status) OVER (PARTITION BY e.student_id ORDER BY y.year_position, e.id) AS previous_status,
               LAG(e.active) OVER (PARTITION BY e.student_id ORDER BY y.year_position, e.id) AS previous_active,
               LAG(y.year_position) OVER (PARTITION BY e.student_id ORDER BY y.year_position, e.id) AS previous_position
        FROM student_enrollments e
        JOIN (SELECT id, ROW_NUMBER() OVER (ORDER BY start_date, id) AS year_position FROM academic_years) y
          ON y.id = e.academic_year_id
    ) ordered_years
) episodes;

INSERT INTO programme_enrollments
    (id, student_id, programme_id, status, ended_on, reconciliation_required, created_at, updated_at, active)
SELECT parent_id, student_id, programme_id, status,
       CASE WHEN status <> 'ENROLLED' THEN TIMESTAMPADD(DAY, 1, end_date) END,
       FALSE,
       created_at, updated_at, active
FROM (
    SELECT m.parent_id, e.student_id, e.programme_id, e.status, e.created_at, e.updated_at, e.active,
           y.end_date,
           ROW_NUMBER() OVER (PARTITION BY m.parent_id ORDER BY y.start_date DESC, e.id DESC) AS latest
    FROM enrollment_migration_map m
    JOIN student_enrollments e ON e.id = m.annual_id
    JOIN academic_years y ON y.id = e.academic_year_id
) latest_years
WHERE latest = 1;

UPDATE student_enrollments
SET programme_enrollment_id = (SELECT m.parent_id FROM enrollment_migration_map m WHERE m.annual_id = student_enrollments.id);
ALTER TABLE student_enrollments MODIFY COLUMN programme_enrollment_id BIGINT NOT NULL;
ALTER TABLE student_enrollments ADD CONSTRAINT fk_annual_programme_enrollment
    FOREIGN KEY (programme_enrollment_id) REFERENCES programme_enrollments(id);
CREATE INDEX ix_annual_student ON student_enrollments(student_id);
ALTER TABLE student_enrollments DROP CONSTRAINT uk_student_academic_year;
ALTER TABLE student_enrollments ADD CONSTRAINT uk_programme_enrollment_year
    UNIQUE (programme_enrollment_id, academic_year_id);

CREATE TABLE class_assignments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    programme_enrollment_id BIGINT NOT NULL,
    school_class_id BIGINT NOT NULL,
    starts_on DATE NOT NULL,
    ends_on DATE,
    class_representative BOOLEAN NOT NULL,
    representative_ends_on DATE,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    FOREIGN KEY (programme_enrollment_id) REFERENCES programme_enrollments(id),
    FOREIGN KEY (school_class_id) REFERENCES classes(id),
    CONSTRAINT ck_assignment_interval CHECK (ends_on IS NULL OR ends_on > starts_on)
);

INSERT INTO class_assignments
    (programme_enrollment_id, school_class_id, starts_on, ends_on, class_representative, representative_ends_on, created_at, updated_at, active)
SELECT programme_enrollment_id, school_class_id, starts_on, COALESCE(next_start, ended_on),
       class_representative, representative_ends_on, created_at, updated_at, TRUE
FROM (
    SELECT known.*,
           LEAD(starts_on) OVER (PARTITION BY programme_enrollment_id ORDER BY starts_on, id) AS next_start
    FROM (
        SELECT p.id, e.programme_enrollment_id, p.school_class_id,
               GREATEST(t.start_date, e.enrollment_date) AS starts_on, pe.ended_on,
               p.class_representative, CASE WHEN p.class_representative THEN TIMESTAMPADD(DAY, 1, t.end_date) END
                   AS representative_ends_on, p.created_at, p.updated_at
        FROM student_class_placements p
        JOIN terms t ON t.id = p.term_id
        JOIN student_enrollments e ON e.id = p.student_enrollment_id
        JOIN programme_enrollments pe ON pe.id = e.programme_enrollment_id
        WHERE p.active AND e.active AND t.start_date <= t.end_date AND e.enrollment_date <= t.end_date
    ) known
) dated
WHERE COALESCE(next_start, ended_on) IS NULL OR COALESCE(next_start, ended_on) > starts_on;

UPDATE programme_enrollments pe
SET reconciliation_required = TRUE
WHERE pe.active AND pe.status = 'ENROLLED'
  AND (NOT EXISTS (SELECT 1 FROM class_assignments a WHERE a.programme_enrollment_id = pe.id)
       OR (SELECT COUNT(*) FROM class_assignments a WHERE a.programme_enrollment_id = pe.id)
          < (SELECT COUNT(*) FROM student_class_placements p JOIN student_enrollments e ON e.id = p.student_enrollment_id
             WHERE e.programme_enrollment_id = pe.id AND e.active AND p.active)
       OR EXISTS (SELECT 1 FROM programme_enrollments other
                  WHERE other.student_id = pe.student_id AND other.id <> pe.id
                    AND other.active AND other.status = 'ENROLLED'));

DROP TABLE enrollment_migration_map;
