package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StudentClassPlacementRequest;
import com.schoolmanagementsystem.entity.SchoolClass;
import com.schoolmanagementsystem.entity.StudentClassPlacement;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.SchoolClassRepository;
import com.schoolmanagementsystem.repository.StudentClassPlacementRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import com.schoolmanagementsystem.repository.TermRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;
import static com.schoolmanagementsystem.service.DomainSupport.sameSchool;

@Service
public class StudentClassPlacementService
        extends BaseCrudService<StudentClassPlacement, ResourceResponse> {
    private final StudentClassPlacementRepository placementRepository;
    private final StudentEnrollmentRepository enrollmentRepository;
    private final TermRepository termRepository;
    private final SchoolClassRepository classRepository;

    public StudentClassPlacementService(
            StudentClassPlacementRepository placementRepository,
            StudentEnrollmentRepository enrollmentRepository,
            TermRepository termRepository,
            SchoolClassRepository classRepository) {
        super(placementRepository, "Student class placement");
        this.placementRepository = placementRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.termRepository = termRepository;
        this.classRepository = classRepository;
    }

    @Transactional
    public ResourceResponse create(StudentClassPlacementRequest request) {
        ensureUnique(request.studentEnrollmentId(), request.termId(), null);
        return save(new StudentClassPlacement(), request, true);
    }

    @Transactional
    public ResourceResponse update(Long id, StudentClassPlacementRequest request) {
        StudentClassPlacement placement = requireActive(id);
        ensureUnique(request.studentEnrollmentId(), request.termId(), placement);
        return save(placement, request, false);
    }

    private void ensureUnique(Long enrollmentId, Long termId, StudentClassPlacement current) {
        boolean changed = current == null
                || !current.getStudentEnrollment().getId().equals(enrollmentId)
                || !current.getTerm().getId().equals(termId);
        if (changed && placementRepository.existsByStudentEnrollmentIdAndTermId(enrollmentId, termId)) {
            throw new ConflictException("Student already has a placement for this term");
        }
    }

    private ResourceResponse save(
            StudentClassPlacement placement, StudentClassPlacementRequest request, boolean creating) {
        StudentEnrollment enrollment = require(
                enrollmentRepository, request.studentEnrollmentId(), "Student enrollment");
        Term term = require(termRepository, request.termId(), "Term");
        SchoolClass schoolClass = require(classRepository, request.schoolClassId(), "School class");
        if (!term.getAcademicYear().getId().equals(enrollment.getAcademicYear().getId())) {
            throw new BusinessValidationException("Placement term must belong to enrollment academic year");
        }
        sameSchool(enrollment.getStudent().getSchool().getId(), schoolClass.getSchool().getId(), "Class");
        boolean representative = Boolean.TRUE.equals(request.classRepresentative());
        if (representative) {
            boolean taken = creating
                    ? placementRepository.existsBySchoolClassIdAndTermIdAndClassRepresentativeTrueAndActiveTrue(
                            schoolClass.getId(), term.getId())
                    : placementRepository.existsBySchoolClassIdAndTermIdAndClassRepresentativeTrueAndActiveTrueAndIdNot(
                            schoolClass.getId(), term.getId(), placement.getId());
            if (taken) throw new ConflictException("This class already has a representative for this term");
        }
        placement.setStudentEnrollment(enrollment);
        placement.setTerm(term);
        placement.setSchoolClass(schoolClass);
        placement.setClassRepresentative(representative);
        return toResponse(placementRepository.save(placement));
    }

    @Override
    protected ResourceResponse toResponse(StudentClassPlacement placement) {
        return EntityMapper.map(placement);
    }
}
