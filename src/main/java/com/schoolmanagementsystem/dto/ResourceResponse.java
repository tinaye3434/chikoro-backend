package com.schoolmanagementsystem.dto;

import java.util.Map;

public record ResourceResponse(Long id, String resource, Map<String, Object> fields, Audit audit) {}
