package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.RoleEnum;
import java.util.List;

public record DashboardResponse(
        RoleEnum role, String scope, Reference term, List<Metric> metrics, List<Section> sections) {
    public record Metric(String label, String value) {}
    public record Section(String title, String emptyMessage, List<Row> rows) {}
    public record Row(String label, String detail, Long attendanceSessionId, Long count) {
        public Row(String label, String detail) {
            this(label, detail, null, null);
        }

        public Row(String label, String detail, Long attendanceSessionId) {
            this(label, detail, attendanceSessionId, null);
        }
    }
}
