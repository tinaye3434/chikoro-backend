package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Term;
public interface TermRepository extends ActiveRepository<Term> {
    boolean existsByAcademicYearIdAndTermNumber(Long academicYearId, Integer termNumber);
}
