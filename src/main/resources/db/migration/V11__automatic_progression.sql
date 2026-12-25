CREATE TABLE progression_decisions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    source_enrollment_id BIGINT NOT NULL,
    next_enrollment_id BIGINT,
    status ENUM('AWAITING_NEXT_YEAR', 'GRADUATED', 'PROMOTED', 'RESULTS_PENDING', 'REVERSED', 'REVIEW_REQUIRED', 'UPHELD') NOT NULL,
    required_course_ids VARCHAR(2000) NOT NULL,
    reviewed_at TIMESTAMP(6),
    review_reason VARCHAR(1000),
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_progression_source_year UNIQUE (source_enrollment_id),
    CONSTRAINT fk_progression_source FOREIGN KEY (source_enrollment_id) REFERENCES student_enrollments(id),
    CONSTRAINT fk_progression_next FOREIGN KEY (next_enrollment_id) REFERENCES student_enrollments(id)
);

CREATE TABLE progression_audit (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    decision_id BIGINT NOT NULL,
    action VARCHAR(40) NOT NULL,
    reason VARCHAR(1000),
    actor VARCHAR(255),
    recorded_at TIMESTAMP(6) NOT NULL,
    FOREIGN KEY (decision_id) REFERENCES progression_decisions(id)
);
