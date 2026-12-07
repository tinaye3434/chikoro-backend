package com.schoolmanagementsystem.dto;

import java.time.LocalDateTime;

public record Audit(LocalDateTime createdAt, LocalDateTime updatedAt, boolean active) {}
