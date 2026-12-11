package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.ClassAcademicYear;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClassAcademicYearRepository extends ActiveRepository<ClassAcademicYear> {
    boolean existsBySchoolClassIdAndAcademicYearId(Long schoolClassId, Long academicYearId);

    /**
     * A class year with the scope a billing run validates it against (D19): the academic year it belongs
     * to and the school of its class, both read after the repository transaction has closed.
     */
    @EntityGraph(attributePaths = {"academicYear", "schoolClass", "schoolClass.school"})
    @Query("select classYear from ClassAcademicYear classYear where classYear.id = :id")
    Optional<ClassAcademicYear> findWithScopeById(@Param("id") Long id);
}
