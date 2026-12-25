package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.SchoolClass;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
public interface SchoolClassRepository extends ActiveRepository<SchoolClass> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from SchoolClass c where c.id = :id and c.active = true")
    Optional<SchoolClass> lockForRepresentative(@Param("id") Long id);
    /**
     * A class with the school scope a billing run validates after the repository transaction closes.
     */
    @EntityGraph(attributePaths = {"school"})
    @Query("select schoolClass from SchoolClass schoolClass where schoolClass.id = :id")
    Optional<SchoolClass> findWithScopeById(@Param("id") Long id);
}
