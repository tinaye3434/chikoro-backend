package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AcademicYearRequest;
import com.schoolmanagementsystem.entity.AcademicYear;
import com.schoolmanagementsystem.repository.AcademicYearRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AcademicYearService {

    private final AcademicYearRepository academicYearRepository;

    public AcademicYearService(AcademicYearRepository academicYearRepository)
    {
        this.academicYearRepository = academicYearRepository;
    }

    public AcademicYear create(AcademicYearRequest request) {
        AcademicYear academicYear = new AcademicYear();
        academicYear.setName(request.getName());
        academicYear.setStartDate(request.getStartDate());
        academicYear.setEndDate(request.getEndDate());
        return academicYearRepository.save(academicYear);

    }

    public List<AcademicYear> getAllAcademicYears() {
        return academicYearRepository.findAll();
    }

    public AcademicYear getAcademicYearById(Long academicYearId) {
        return academicYearRepository.findById(academicYearId)
                .orElseThrow(() -> new RuntimeException("Academic Year not found"));
    }

    public AcademicYear update(Long academicYearId, AcademicYearRequest request) {
        AcademicYear academicYear = getAcademicYearById(academicYearId);
        academicYear.setName(request.getName());
        academicYear.setStartDate(request.getStartDate());
        academicYear.setEndDate(request.getEndDate());
        return academicYearRepository.save(academicYear);

    }
}
