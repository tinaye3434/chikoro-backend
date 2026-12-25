package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.TermRequest;
import com.schoolmanagementsystem.entity.AcademicYear;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.AcademicYearRepository;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import com.schoolmanagementsystem.repository.TermRepository;
import java.util.TreeSet;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.ordered;
import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class TermService extends BaseCrudService<Term, ResourceResponse> {
    private final TermRepository termRepository;
    private final AcademicYearRepository academicYearRepository;
    private final ClassAssignmentRepository assignments;
    private final ProgressionService progression;

    public TermService(
            TermRepository termRepository,
            AcademicYearRepository academicYearRepository, ClassAssignmentRepository assignments,
            ProgressionService progression) {
        super(termRepository, "Term");
        this.termRepository = termRepository;
        this.academicYearRepository = academicYearRepository;
        this.assignments = assignments;
        this.progression = progression;
    }

    @Transactional
    public ResourceResponse create(TermRequest request) {
        ensureNumberAvailable(request.academicYearId(), request.termNumber(), null);
        return save(new Term(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, TermRequest request) {
        Term term = requireActive(id);
        ensureNumberAvailable(request.academicYearId(), request.termNumber(), term);
        var affected = new TreeSet<>(assignments.affectedAnnualIdsByTerm(id));
        ResourceResponse response = save(term, request);
        affected.addAll(assignments.affectedAnnualIdsByTerm(id));
        affected.forEach(progression::evaluate);
        return response;
    }

    @Override
    @Transactional
    public void delete(Long id) {
        var affected = assignments.affectedAnnualIdsByTerm(id);
        super.delete(id);
        affected.forEach(progression::evaluate);
    }

    private void ensureNumberAvailable(Long yearId, Integer termNumber, Term current) {
        boolean changed = current == null
                || !current.getAcademicYear().getId().equals(yearId)
                || !current.getTermNumber().equals(termNumber);
        if (changed && termRepository.existsByAcademicYearIdAndTermNumber(yearId, termNumber)) {
            throw new ConflictException("Term number already exists in academic year");
        }
    }

    private ResourceResponse save(Term term, TermRequest request) {
        ordered(request.startDate(), request.endDate(), "Term");
        AcademicYear academicYear =
                require(academicYearRepository, request.academicYearId(), "Academic year");
        if (request.startDate().isBefore(academicYear.getStartDate())
                || request.endDate().isAfter(academicYear.getEndDate())) {
            throw new BusinessValidationException("Term dates must be within the academic year");
        }
        term.setName(normalizedText(request.name()));
        term.setTermNumber(request.termNumber());
        term.setStartDate(request.startDate());
        term.setEndDate(request.endDate());
        term.setAcademicYear(academicYear);
        return toResponse(termRepository.save(term));
    }

    @Override
    protected ResourceResponse toResponse(Term term) {
        return EntityMapper.map(term);
    }
}
