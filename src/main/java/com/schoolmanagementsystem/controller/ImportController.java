package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ImportCatalog;
import com.schoolmanagementsystem.dto.ImportReport;
import com.schoolmanagementsystem.dto.ImportRequest;
import com.schoolmanagementsystem.service.ImportService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Bulk import for the files an administrator already keeps in a spreadsheet.
 *
 * <p>Deliberately not a {@link BaseCrudController}: a call carries many rows and answers with a report,
 * so neither the paged-envelope nor the single-{@code ResourceResponse} contract applies (see
 * {@code specs/10-api-contract.md} §8). Security is still central: {@code SecurityConfig} already makes
 * every {@code POST} on {@code /api/**} an {@code ADMIN} write behind CSRF, so this controller declares
 * no rules of its own.
 */
@RestController
@RequestMapping("/api/imports")
public class ImportController {
    private final ImportService importService;

    public ImportController(ImportService importService) {
        this.importService = importService;
    }

    /** The resources that accept a file, with the columns and examples a template is built from. */
    @GetMapping
    public ImportCatalog catalog() {
        return importService.catalog();
    }

    /**
     * Imports one resource. {@code dryRun} runs every row through the same checks and rolls the rows
     * back, so the SPA can show the verdicts before anything is written.
     */
    @PostMapping("/{resource}")
    public ImportReport run(@PathVariable String resource, @RequestBody ImportRequest request) {
        return importService.run(resource, request);
    }
}
