package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.AcademicYearRequest;
import com.schoolmanagementsystem.entity.AcademicYear;
import com.schoolmanagementsystem.service.AcademicYearService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/academic-years")
public class AcademicYearController {

    private final AcademicYearService academicYearService;

    public AcademicYearController(AcademicYearService academicYearService) {
        this.academicYearService = academicYearService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AcademicYear create(@Valid @RequestBody AcademicYearRequest request) {
        return academicYearService.create(request);
    }

    @GetMapping
    public AcademicYear getAcademicYearById(Long id) {
        return academicYearService.getAcademicYearById(id);
    }

    @GetMapping
    public List<AcademicYear> getAcademicYears() {
        return academicYearService.getAllAcademicYears();
    }

    @PutMapping
    public AcademicYear update(@PathVariable Long id, @Valid @RequestBody AcademicYearRequest request) {
        return academicYearService.update(id,request);
    }
}
