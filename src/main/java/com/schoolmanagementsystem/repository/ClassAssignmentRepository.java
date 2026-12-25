package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.ClassAssignment;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;

public interface ClassAssignmentRepository extends ActiveRepository<ClassAssignment> {
    @Query("""
            select distinct y.id from StudentEnrollment y, ClassAssignment a, ClassCourse o
            where o.term.id = :termId and o.active = true and y.active = true and a.active = true
              and y.academicYear = o.term.academicYear and a.programmeEnrollment = y.programmeEnrollment
              and o.schoolClass = a.schoolClass and a.startsOn <= o.term.endDate
              and (a.endsOn is null or (a.endsOn > o.term.startDate and a.endsOn > y.enrollmentDate))
              and y.enrollmentDate <= o.term.endDate
            order by y.id
            """)
    List<Long> affectedAnnualIdsByTerm(Long termId);
    @Query("""
            select distinct y.id from StudentEnrollment y join ClassAssignment a
              on a.programmeEnrollment = y.programmeEnrollment
            where y.academicYear.id = :yearId and y.active = true and a.active = true
              and a.schoolClass.id = :classId
              and a.startsOn <= :end and (a.endsOn is null or (a.endsOn > :start and a.endsOn > y.enrollmentDate))
              and y.enrollmentDate <= :end
            order by y.id
            """)
    List<Long> affectedAnnualIds(Long classId, Long yearId, LocalDate start, LocalDate end);

    @Query("""
            select (count(a) > 0) from ClassAssignment a
            where a.schoolClass.id = :classId and a.id <> :assignmentId and a.active = true
              and a.classRepresentative = true and a.programmeEnrollment.active = true
              and a.startsOn <= :date and (a.endsOn is null or a.endsOn > :date)
              and (a.representativeEndsOn is null or a.representativeEndsOn > :date)
            """)
    boolean hasOtherRepresentative(Long classId, Long assignmentId, LocalDate date);
    @Query("""
            select a from StudentEnrollment y join ClassAssignment a
              on a.programmeEnrollment = y.programmeEnrollment
            join fetch a.programmeEnrollment p join fetch p.student s join fetch a.schoolClass
            where y.academicYear.id = :academicYearId and y.active = true and a.active = true
              and s.school.id = :schoolId and s.active = true and p.active = true
              and a.startsOn <= :end and (a.endsOn is null or (a.endsOn > :start and a.endsOn > y.enrollmentDate))
              and y.enrollmentDate <= :end
            order by a.startsOn, a.id
            """)
    List<ClassAssignment> findOverlappingTerm(Long schoolId, Long academicYearId, LocalDate start, LocalDate end);

    @Query("""
            select (count(a) > 0) from StudentEnrollment y join ClassAssignment a
              on a.programmeEnrollment = y.programmeEnrollment
            where y.student.id = :studentId and y.academicYear.id = :academicYearId and y.active = true
              and a.schoolClass.id = :classId and a.active = true and a.programmeEnrollment.active = true
              and y.enrollmentDate <= :end
              and a.startsOn <= :end and (a.endsOn is null or (a.endsOn > :start and a.endsOn > y.enrollmentDate))
            """)
    boolean studentWasInClassDuring(Long studentId, Long classId, LocalDate start, LocalDate end, Long academicYearId);

    default boolean studentWasInClassOn(Long studentId, Long classId, LocalDate date, Long academicYearId) {
        return studentWasInClassDuring(studentId, classId, date, date, academicYearId);
    }

    @Query("""
            select a from ClassAssignment a join fetch a.schoolClass
            where a.programmeEnrollment.student.id = :studentId and a.active = true
              and a.programmeEnrollment.active = true and a.classRepresentative = true
              and (a.programmeEnrollment.endedOn is null or a.programmeEnrollment.endedOn > :date)
              and a.startsOn <= :date and (a.endsOn is null or a.endsOn > :date)
              and (a.representativeEndsOn is null or a.representativeEndsOn > :date)
            """)
    List<ClassAssignment> findRepresentedByStudentOn(Long studentId, LocalDate date);

    List<ClassAssignment> findByProgrammeEnrollmentIdAndActiveTrueOrderByStartsOn(Long enrollmentId);

    Optional<ClassAssignment> findFirstByProgrammeEnrollmentIdAndEndsOnIsNullAndActiveTrue(Long enrollmentId);

    @Query("""
            select distinct o.course.id from StudentEnrollment y, ClassAssignment a, ClassCourse o
            where y.id = :annualId and y.active = true
              and a.programmeEnrollment = y.programmeEnrollment and a.active = true
              and o.active = true and o.term.active = true and o.term.academicYear = y.academicYear
              and o.schoolClass = a.schoolClass and a.startsOn <= o.term.endDate
              and (a.endsOn is null or (a.endsOn > o.term.startDate and a.endsOn > y.enrollmentDate))
              and y.enrollmentDate <= o.term.endDate
            order by o.course.id
            """)
    List<Long> offeredCourseIds(Long annualId);

    @Query("""
            select a from ClassAssignment a
            where a.programmeEnrollment.id = :enrollmentId and a.active = true
              and a.startsOn <= :date and (a.endsOn is null or a.endsOn > :date)
            """)
    Optional<ClassAssignment> findAt(Long enrollmentId, LocalDate date);
}
