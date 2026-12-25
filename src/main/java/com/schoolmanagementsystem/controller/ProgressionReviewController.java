package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ProgressionReviewRequest;
import com.schoolmanagementsystem.dto.ProgressionSummary;
import com.schoolmanagementsystem.service.ProgressionService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/progression-reviews")
public class ProgressionReviewController {
    private final ProgressionService progressionService;

    public ProgressionReviewController(ProgressionService progressionService) {
        this.progressionService = progressionService;
    }

    @PostMapping("/{id}/resolve")
    public ProgressionSummary resolve(
            @PathVariable Long id, @Valid @RequestBody ProgressionReviewRequest request) {
        return progressionService.review(id, request);
    }
}
