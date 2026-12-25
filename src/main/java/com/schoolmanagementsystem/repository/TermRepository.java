package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Term;
import java.util.Optional;
import java.time.LocalDate;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TermRepository extends ActiveRepository<Term> {
    Optional<Term> findFirstByActiveTrueAndStartDateLessThanEqualAndEndDateGreaterThanEqualOrderByStartDateDescIdAsc(
            LocalDate date, LocalDate sameDate);
    boolean existsByAcademicYearIdAndTermNumber(Long academicYearId, Integer termNumber);

    /**
     * A term with its academic year, read by a billing run (D19) outside a transaction: the year is what
     * decides which enrollments are in scope.
     */
    @EntityGraph(attributePaths = "academicYear")
    @Query("select term from Term term where term.id = :id")
    Optional<Term> findWithAcademicYearById(@Param("id") Long id);
}
