-- D26: a class describes who studies together, while each annual enrolment describes what
-- programme a student studies. A term class may therefore contain multiple programmes.

ALTER TABLE classes DROP CONSTRAINT fk_class_programme;
ALTER TABLE classes DROP COLUMN programme_id;
