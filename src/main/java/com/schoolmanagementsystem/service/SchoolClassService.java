package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolClassRequest;
import com.schoolmanagementsystem.entity.AcademicYear;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.entity.SchoolClass;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.repository.AcademicYearRepository;
import com.schoolmanagementsystem.repository.ProgrammeRepository;
import com.schoolmanagementsystem.repository.SchoolClassRepository;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.security.SessionCampus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class SchoolClassService extends BaseCrudService<SchoolClass, ResourceResponse> {
    private final SchoolClassRepository classRepository;
    private final SchoolRepository schoolRepository;
    private final ProgrammeRepository programmeRepository;
    private final AcademicYearRepository academicYearRepository;

    public SchoolClassService(
            SchoolClassRepository classRepository,
            SchoolRepository schoolRepository,
            ProgrammeRepository programmeRepository,
            AcademicYearRepository academicYearRepository) {
        super(classRepository, "School class");
        this.classRepository = classRepository;
        this.schoolRepository = schoolRepository;
        this.programmeRepository = programmeRepository;
        this.academicYearRepository = academicYearRepository;
    }

    @Transactional
    public ResourceResponse create(SchoolClassRequest request) {
        return save(new SchoolClass(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, SchoolClassRequest request) {
        return save(requireActive(id), request);
    }

    private ResourceResponse save(SchoolClass schoolClass, SchoolClassRequest request) {
        School school = school(schoolClass, request.schoolId());
        AcademicYear startYear = require(
                academicYearRepository, request.startAcademicYearId(), "Start academic year");
        AcademicYear endYear = require(
                academicYearRepository, request.endAcademicYearId(), "End academic year");
        if (endYear.getEndDate().isBefore(startYear.getStartDate())) {
            throw new BusinessValidationException(
                    "End academic year must not precede start academic year");
        }
        schoolClass.setName(normalizedText(request.name()));
        schoolClass.setSchool(school);
        schoolClass.setProgramme(require(programmeRepository, request.programmeId(), "Programme"));
        schoolClass.setStartAcademicYear(startYear);
        schoolClass.setEndAcademicYear(endYear);
        return toResponse(classRepository.save(schoolClass));
    }

    /** A school office writes its own classes; an office above a school names the campus (D19, T1c). */
    private School school(SchoolClass schoolClass, Long requestedSchoolId) {
        String refusal = "A school office writes its own classes";
        SessionCampus.requireOwn(
                schoolClass.getSchool() == null ? null : schoolClass.getSchool().getId(), refusal);
        Long schoolId = SessionCampus.resolve(requestedSchoolId, refusal);
        if (schoolId == null) {
            throw new BusinessValidationException("A class needs a school");
        }
        return require(schoolRepository, schoolId, "School");
    }

    @Override
    protected ResourceResponse toResponse(SchoolClass schoolClass) {
        return EntityMapper.map(schoolClass);
    }
}
