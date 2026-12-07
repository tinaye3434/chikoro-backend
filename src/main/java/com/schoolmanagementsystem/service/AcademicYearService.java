package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AcademicYearRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AcademicYear;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.AcademicYearRepository;
import com.schoolmanagementsystem.repository.SchoolRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.ordered;
import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class AcademicYearService extends BaseCrudService<AcademicYear, ResourceResponse> {
    private final AcademicYearRepository academicYearRepository;
    private final SchoolRepository schoolRepository;

    public AcademicYearService(
            AcademicYearRepository academicYearRepository,
            SchoolRepository schoolRepository) {
        super(academicYearRepository, "Academic year");
        this.academicYearRepository = academicYearRepository;
        this.schoolRepository = schoolRepository;
    }

    @Transactional
    public ResourceResponse create(AcademicYearRequest request) {
        String name = normalizedText(request.name());
        ensureNameAvailable(request.schoolId(), name, null);
        return save(new AcademicYear(), request, name);
    }

    @Transactional
    public ResourceResponse update(Long id, AcademicYearRequest request) {
        AcademicYear academicYear = requireActive(id);
        String name = normalizedText(request.name());
        ensureNameAvailable(request.schoolId(), name, academicYear);
        return save(academicYear, request, name);
    }

    private void ensureNameAvailable(Long schoolId, String name, AcademicYear current) {
        boolean changed = current == null
                || !current.getSchool().getId().equals(schoolId)
                || !current.getName().equalsIgnoreCase(name);
        if (changed && academicYearRepository.existsBySchoolIdAndNameIgnoreCase(schoolId, name)) {
            throw new ConflictException("Academic year name already exists for school");
        }
    }

    private ResourceResponse save(
            AcademicYear academicYear, AcademicYearRequest request, String name) {
        ordered(request.startDate(), request.endDate(), "Academic year");
        academicYear.setName(name);
        academicYear.setStartDate(request.startDate());
        academicYear.setEndDate(request.endDate());
        academicYear.setSchool(require(schoolRepository, request.schoolId(), "School"));
        return toResponse(academicYearRepository.save(academicYear));
    }

    @Override
    protected ResourceResponse toResponse(AcademicYear academicYear) {
        return EntityMapper.map(academicYear);
    }
}
