package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.AcademicYearRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AcademicYear;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.AcademicYearRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.ordered;

@Service
public class AcademicYearService extends BaseCrudService<AcademicYear, ResourceResponse> {
    private final AcademicYearRepository academicYearRepository;
    private final ProgressionService progressionService;

    public AcademicYearService(AcademicYearRepository academicYearRepository, ProgressionService progressionService) {
        super(academicYearRepository, "Academic year");
        this.academicYearRepository = academicYearRepository;
        this.progressionService = progressionService;
    }

    @Transactional
    public ResourceResponse create(AcademicYearRequest request) {
        String name = normalizedText(request.name());
        ensureNameAvailable(name, null);
        return save(new AcademicYear(), request, name);
    }

    @Transactional
    public ResourceResponse update(Long id, AcademicYearRequest request) {
        AcademicYear academicYear = requireActive(id);
        String name = normalizedText(request.name());
        ensureNameAvailable(name, academicYear);
        return save(academicYear, request, name);
    }

    /**
     * The calendar is national (D13): one year per name for the whole country, so the check is not
     * narrowed to a school any more. Deleted years keep their row, so a name stays taken and the
     * message is a clean 409 instead of a unique-key violation.
     */
    private void ensureNameAvailable(String name, AcademicYear current) {
        boolean changed = current == null || !current.getName().equalsIgnoreCase(name);
        if (changed && academicYearRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Academic year name already exists");
        }
    }

    private ResourceResponse save(
            AcademicYear academicYear, AcademicYearRequest request, String name) {
        ordered(request.startDate(), request.endDate(), "Academic year");
        academicYear.setName(name);
        academicYear.setStartDate(request.startDate());
        academicYear.setEndDate(request.endDate());
        ResourceResponse response = toResponse(academicYearRepository.save(academicYear));
        progressionService.retryAwaiting();
        return response;
    }

    @Override
    protected ResourceResponse toResponse(AcademicYear academicYear) {
        return EntityMapper.map(academicYear);
    }
}
