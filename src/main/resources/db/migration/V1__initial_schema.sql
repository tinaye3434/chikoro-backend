CREATE TABLE schools (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone_number VARCHAR(255),
    address VARCHAR(255),
    status ENUM('ACTIVE', 'INACTIVE') NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL
);

CREATE TABLE roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_roles_name UNIQUE (name)
);

CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_users_username UNIQUE (username),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
);

CREATE TABLE academic_years (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    start_date DATE,
    end_date DATE,
    school_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_academic_year_school_name UNIQUE (school_id, name),
    CONSTRAINT fk_academic_year_school FOREIGN KEY (school_id) REFERENCES schools (id)
);

CREATE TABLE terms (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    term_number INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    academic_year_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_term_academic_year_number UNIQUE (academic_year_id, term_number),
    CONSTRAINT fk_term_academic_year FOREIGN KEY (academic_year_id) REFERENCES academic_years (id)
);

CREATE TABLE programmes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    duration_years INTEGER NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_programme_code UNIQUE (code)
);

CREATE TABLE courses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(255),
    name VARCHAR(255),
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_course_code UNIQUE (code)
);

CREATE TABLE classes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    school_id BIGINT NOT NULL,
    programme_id BIGINT NOT NULL,
    start_academic_year_id BIGINT NOT NULL,
    end_academic_year_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT fk_class_school FOREIGN KEY (school_id) REFERENCES schools (id),
    CONSTRAINT fk_class_programme FOREIGN KEY (programme_id) REFERENCES programmes (id),
    CONSTRAINT fk_class_start_year FOREIGN KEY (start_academic_year_id) REFERENCES academic_years (id),
    CONSTRAINT fk_class_end_year FOREIGN KEY (end_academic_year_id) REFERENCES academic_years (id)
);

CREATE TABLE class_academic_years (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    study_year INTEGER NOT NULL CHECK (study_year >= 1),
    class_id BIGINT NOT NULL,
    academic_year_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_class_academic_year UNIQUE (class_id, academic_year_id),
    CONSTRAINT uk_class_study_year UNIQUE (class_id, study_year),
    CONSTRAINT fk_class_year_class FOREIGN KEY (class_id) REFERENCES classes (id),
    CONSTRAINT fk_class_year_academic_year FOREIGN KEY (academic_year_id) REFERENCES academic_years (id)
);

CREATE TABLE lecturers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    gender CHAR(1),
    email VARCHAR(255),
    phone_number VARCHAR(255),
    user_id BIGINT NOT NULL,
    school_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_lecturer_user UNIQUE (user_id),
    CONSTRAINT fk_lecturer_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_lecturer_school FOREIGN KEY (school_id) REFERENCES schools (id)
);

CREATE TABLE students (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(255) NOT NULL,
    surname VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    student_number VARCHAR(255) NOT NULL,
    address VARCHAR(255),
    phone_number VARCHAR(255),
    school_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_students_email UNIQUE (email),
    CONSTRAINT uk_students_number UNIQUE (student_number),
    CONSTRAINT uk_students_user UNIQUE (user_id),
    CONSTRAINT uk_student_school_number UNIQUE (school_id, student_number),
    CONSTRAINT fk_student_school FOREIGN KEY (school_id) REFERENCES schools (id),
    CONSTRAINT fk_student_user FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE student_enrollments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    class_academic_year_id BIGINT NOT NULL,
    enrollment_date DATE NOT NULL,
    status ENUM('COMPLETED', 'ENROLLED', 'WITHDRAWN') NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_student_class_year UNIQUE (student_id, class_academic_year_id),
    CONSTRAINT fk_enrollment_student FOREIGN KEY (student_id) REFERENCES students (id),
    CONSTRAINT fk_enrollment_class_year FOREIGN KEY (class_academic_year_id) REFERENCES class_academic_years (id)
);

CREATE TABLE class_courses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    class_academic_year_id BIGINT NOT NULL,
    course_id BIGINT NOT NULL,
    lecturer_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_class_year_course UNIQUE (class_academic_year_id, course_id),
    CONSTRAINT fk_class_course_class_year FOREIGN KEY (class_academic_year_id) REFERENCES class_academic_years (id),
    CONSTRAINT fk_class_course_course FOREIGN KEY (course_id) REFERENCES courses (id),
    CONSTRAINT fk_class_course_lecturer FOREIGN KEY (lecturer_id) REFERENCES lecturers (id)
);

CREATE TABLE attendance_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    class_course_id BIGINT NOT NULL,
    term_id BIGINT NOT NULL,
    session_date DATE NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT fk_attendance_session_course FOREIGN KEY (class_course_id) REFERENCES class_courses (id),
    CONSTRAINT fk_attendance_session_term FOREIGN KEY (term_id) REFERENCES terms (id)
);

CREATE TABLE attendance_record (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attendance_session_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    status BOOLEAN NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_session_student UNIQUE (attendance_session_id, student_id),
    CONSTRAINT fk_attendance_record_session FOREIGN KEY (attendance_session_id) REFERENCES attendance_sessions (id),
    CONSTRAINT fk_attendance_record_student FOREIGN KEY (student_id) REFERENCES students (id)
);

CREATE TABLE coursework_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    class_course_id BIGINT NOT NULL,
    term_id BIGINT NOT NULL,
    mark DECIMAL(38, 2) NOT NULL,
    max_mark DECIMAL(38, 2) NOT NULL,
    status ENUM('FAIL', 'PASS') NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_coursework_student_course_term UNIQUE (student_id, class_course_id, term_id),
    CONSTRAINT fk_coursework_student FOREIGN KEY (student_id) REFERENCES students (id),
    CONSTRAINT fk_coursework_class_course FOREIGN KEY (class_course_id) REFERENCES class_courses (id),
    CONSTRAINT fk_coursework_term FOREIGN KEY (term_id) REFERENCES terms (id)
);

CREATE TABLE annual_exam_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    class_course_id BIGINT NOT NULL,
    mark DECIMAL(38, 2) NOT NULL,
    max_mark DECIMAL(38, 2) NOT NULL,
    status ENUM('FAIL', 'PASS') NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_annual_student_course UNIQUE (student_id, class_course_id),
    CONSTRAINT fk_annual_result_student FOREIGN KEY (student_id) REFERENCES students (id),
    CONSTRAINT fk_annual_result_class_course FOREIGN KEY (class_course_id) REFERENCES class_courses (id)
);

CREATE TABLE fee_types (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(255),
    name VARCHAR(255),
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_fee_type_code UNIQUE (code)
);

CREATE TABLE fee_structure (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    fee_type_id BIGINT NOT NULL,
    school_id BIGINT NOT NULL,
    amount DECIMAL(38, 2) NOT NULL,
    currency ENUM('USD', 'ZAR', 'ZWG') NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_fee_structure_school_type_currency UNIQUE (school_id, fee_type_id, currency),
    CONSTRAINT fk_fee_structure_type FOREIGN KEY (fee_type_id) REFERENCES fee_types (id),
    CONSTRAINT fk_fee_structure_school FOREIGN KEY (school_id) REFERENCES schools (id)
);

CREATE TABLE invoices (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(255) NOT NULL,
    school_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    term_id BIGINT NOT NULL,
    total_amount DECIMAL(38, 2) NOT NULL,
    amount_paid DECIMAL(38, 2) NOT NULL,
    balance DECIMAL(38, 2) NOT NULL,
    currency ENUM('USD', 'ZAR', 'ZWG') NOT NULL,
    status ENUM('PAID', 'PARTIALLY_PAID', 'UNPAID') NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_invoices_number UNIQUE (invoice_number),
    CONSTRAINT fk_invoice_school FOREIGN KEY (school_id) REFERENCES schools (id),
    CONSTRAINT fk_invoice_student FOREIGN KEY (student_id) REFERENCES students (id),
    CONSTRAINT fk_invoice_term FOREIGN KEY (term_id) REFERENCES terms (id)
);

CREATE TABLE invoice_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_id BIGINT NOT NULL,
    fee_type_id BIGINT NOT NULL,
    amount DECIMAL(38, 2),
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT fk_invoice_item_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id),
    CONSTRAINT fk_invoice_item_fee_type FOREIGN KEY (fee_type_id) REFERENCES fee_types (id)
);

CREATE TABLE payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    school_id BIGINT NOT NULL,
    invoice_id BIGINT NOT NULL,
    amount DECIMAL(38, 2) NOT NULL,
    receipt_number VARCHAR(255) NOT NULL,
    status ENUM('COMPLETED', 'FAILED', 'PENDING') NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_payment_receipt UNIQUE (receipt_number),
    CONSTRAINT fk_payment_school FOREIGN KEY (school_id) REFERENCES schools (id),
    CONSTRAINT fk_payment_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id)
);

CREATE INDEX idx_academic_year_school ON academic_years (school_id);
CREATE INDEX idx_term_year ON terms (academic_year_id);
CREATE INDEX idx_class_school ON classes (school_id);
CREATE INDEX idx_student_school ON students (school_id);
CREATE INDEX idx_enrollment_student_status ON student_enrollments (student_id, status, active);
CREATE INDEX idx_attendance_session_term ON attendance_sessions (term_id);
CREATE INDEX idx_attendance_record_student ON attendance_record (student_id);
CREATE INDEX idx_coursework_student ON coursework_results (student_id);
CREATE INDEX idx_annual_result_student ON annual_exam_results (student_id);
CREATE INDEX idx_invoice_student_term ON invoices (student_id, term_id);
CREATE INDEX idx_payment_invoice_status ON payments (invoice_id, status, active);
