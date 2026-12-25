package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.ProgressionDecisionStatus;

public record ProgressionSummary(
        ProgressionDecisionStatus status, Long nextEnrollmentId, String reviewReason, Long decisionId) {}
