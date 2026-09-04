package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.AnnualExamResultRequest;
import com.schoolmanagementsystem.entity.AnnualExamResult;
import com.schoolmanagementsystem.service.AnnualExamResultService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/annual-exam-result")
public class AnnualExamResultController {

    private final AnnualExamResultService annualExamResultService;

    private AnnualExamResultController(AnnualExamResultService annualExamResultService) {
        this.annualExamResultService = annualExamResultService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AnnualExamResult create(AnnualExamResultRequest request){
        return annualExamResultService.create(request);
    }

    @PutMapping("{id}")
    public AnnualExamResult update(@PathVariable Long id, @Valid @RequestBody AnnualExamResultRequest request){
        return annualExamResultService.update(id, request);
    }

    @GetMapping
    public List<AnnualExamResult> fetchAll(){
        return annualExamResultService.getAllResults();
    }

    @GetMapping("/{id}")
    public AnnualExamResult fetchById(@PathVariable Long id){
        return annualExamResultService.getById(id);
    }
}
