package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.DashboardResponse;
import com.schoolmanagementsystem.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DashboardController {
    private final DashboardService dashboard;

    public DashboardController(DashboardService dashboard) {
        this.dashboard = dashboard;
    }

    @GetMapping("/api/dashboard")
    public DashboardResponse dashboard() {
        return dashboard.snapshot();
    }
}
