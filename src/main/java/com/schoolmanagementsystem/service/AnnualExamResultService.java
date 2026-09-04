package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AnnualExamResultRequest;
import com.schoolmanagementsystem.entity.AnnualExamResult;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.repository.AnnualExamResultRepository;
import lombok.Getter;
import lombok.Setter;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@Getter
@Setter

public class AnnualExamResultService {

    private final AnnualExamResultRepository annualExamResultRepository;

    private AnnualExamResultService (AnnualExamResultRepository annualExamResultRepository){
        this.annualExamResultRepository = annualExamResultRepository;
    }

    public AnnualExamResult create(AnnualExamResultRequest request) {
        AnnualExamResult annualExamResult = new AnnualExamResult();
        annualExamResult.setStudent(request.getStudent());
        annualExamResult.setMark(request.getMark());
        annualExamResult.setMaxMark(request.getMaxMark());
        return annualExamResultRepository.save(annualExamResult);
    }

    public AnnualExamResult getById(Long id){
        return annualExamResultRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Result not found"));
    }

    public List<AnnualExamResult> getAllResults(){
        return annualExamResultRepository.findAll();
    }

    public AnnualExamResult update(Long id,AnnualExamResultRequest request){
        AnnualExamResult annualExamResult = annualExamResultRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Result not found"));

        annualExamResult.setMark(request.getMark());
        annualExamResult.setMaxMark(request.getMaxMark());
        return annualExamResultRepository.save(annualExamResult);

    }
}
