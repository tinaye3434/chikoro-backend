package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.ClassAcademicYearRequest;
import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.AcademicYear;
import com.schoolmanagementsystem.entity.ClassAcademicYear;
import com.schoolmanagementsystem.entity.SchoolClass;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.AcademicYearRepository;
import com.schoolmanagementsystem.repository.ClassAcademicYearRepository;
import com.schoolmanagementsystem.repository.SchoolClassRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;
import static com.schoolmanagementsystem.service.DomainSupport.sameSchool;

@Service
public class ClassAcademicYearService
        extends BaseCrudService<ClassAcademicYear, ResourceResponse> {
    private final ClassAcademicYearRepository classYearRepository;
    private final SchoolClassRepository classRepository;
    private final AcademicYearRepository academicYearRepository;

    public ClassAcademicYearService(
            ClassAcademicYearRepository classYearRepository,
            SchoolClassRepository classRepository,
            AcademicYearRepository academicYearRepository) {
        super(classYearRepository, "Class academic year");
        this.classYearRepository = classYearRepository;
        this.classRepository = classRepository;
        this.academicYearRepository = academicYearRepository;
    }

    @Transactional
    public ResourceResponse create(ClassAcademicYearRequest request) {
        ensureLinkAvailable(request.schoolClassId(), request.academicYearId(), null);
        return save(new ClassAcademicYear(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, ClassAcademicYearRequest request) {
        ClassAcademicYear classYear = requireActive(id);
        ensureLinkAvailable(request.schoolClassId(), request.academicYearId(), classYear);
        return save(classYear, request);
    }

    private void ensureLinkAvailable(Long classId, Long yearId, ClassAcademicYear current) {
        boolean changed = current == null
                || !current.getSchoolClass().getId().equals(classId)
                || !current.getAcademicYear().getId().equals(yearId);
        if (changed && classYearRepository.existsBySchoolClassIdAndAcademicYearId(classId, yearId)) {
            throw new ConflictException("Class is already linked to academic year");
        }
    }

    private ResourceResponse save(
            ClassAcademicYear classAcademicYear, ClassAcademicYearRequest request) {
        SchoolClass schoolClass =
                require(classRepository, request.schoolClassId(), "School class");
        AcademicYear academicYear =
                require(academicYearRepository, request.academicYearId(), "Academic year");
        sameSchool(
                schoolClass.getSchool().getId(), academicYear.getSchool().getId(), "Academic year");
        if (request.studyYear() > schoolClass.getProgramme().getDurationYears()) {
            throw new BusinessValidationException("Study year exceeds programme duration");
        }
        if (academicYear.getStartDate().isBefore(schoolClass.getStartAcademicYear().getStartDate())
                || academicYear.getEndDate().isAfter(schoolClass.getEndAcademicYear().getEndDate())) {
            throw new BusinessValidationException("Academic year is outside class duration");
        }
        classAcademicYear.setStudyYear(request.studyYear());
        classAcademicYear.setSchoolClass(schoolClass);
        classAcademicYear.setAcademicYear(academicYear);
        return toResponse(classYearRepository.save(classAcademicYear));
    }

    @Override
    protected ResourceResponse toResponse(ClassAcademicYear classAcademicYear) {
        return EntityMapper.map(classAcademicYear);
    }
}
