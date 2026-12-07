package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ProgrammeRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.Programme;
import com.schoolmanagementsystem.service.ProgrammeService;
import java.util.Set;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/programmes")
public class ProgrammeController extends BaseCrudController<Programme, ProgrammeRequest, ResourceResponse> {
    private final ProgrammeService programmeService;

    public ProgrammeController(ProgrammeService programmeService) {
        super(programmeService);
        this.programmeService = programmeService;
    }

    @Override protected ResourceResponse createResource(ProgrammeRequest request) { return programmeService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, ProgrammeRequest request) { return programmeService.update(id, request); }
    @Override protected Set<String> sortableFields() { return sortableFields("code", "name", "durationYears"); }
}
