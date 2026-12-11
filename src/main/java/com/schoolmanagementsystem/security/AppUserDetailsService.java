package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.entity.ClassAcademicYear;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.repository.LecturerRepository;
import com.schoolmanagementsystem.repository.StudentEnrollmentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import java.util.List;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Loads a user for authentication. Every rejection path raises the same
 * {@link UsernameNotFoundException}, which Spring Security hides as a generic bad-credentials failure, so
 * the API never reveals whether a username exists.
 *
 * <p>Beyond the role and its office, a login carries the person behind it (decision D16): the
 * {@code students} or {@code lecturers} row it belongs to, and the class years it represents (D17). Those
 * ids are what the self-service screens filter by, and they are resolved here once per login rather than
 * on every request, so the session stays the only place a controller has to look.
 */
@Service
public class AppUserDetailsService implements UserDetailsService {
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final LecturerRepository lecturerRepository;
    private final StudentEnrollmentRepository enrollmentRepository;

    public AppUserDetailsService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            LecturerRepository lecturerRepository,
            StudentEnrollmentRepository enrollmentRepository) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.lecturerRepository = lecturerRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) {
        if (username == null || username.isBlank()) {
            throw invalidCredentials();
        }
        User user = userRepository.findByUsernameIgnoreCase(username.trim())
                .filter(User::isActive)
                .orElseThrow(AppUserDetailsService::invalidCredentials);
        RoleEnum role = RoleEnum.find(user.getRole().getName())
                .orElseThrow(AppUserDetailsService::invalidCredentials);
        Long studentId = studentRepository.findByUserIdAndActiveTrue(user.getId())
                .map(student -> student.getId())
                .orElse(null);
        Long lecturerId = lecturerRepository.findByUserIdAndActiveTrue(user.getId())
                .map(lecturer -> lecturer.getId())
                .orElse(null);
        return new CurrentUser(
                user.getId(),
                user.getUsername(),
                user.getPassword(),
                role,
                user.getZone() == null ? null : user.getZone().getId(),
                user.getZone() == null ? null : user.getZone().getName(),
                user.getSchool() == null ? null : user.getSchool().getId(),
                user.getSchool() == null ? null : user.getSchool().getName(),
                studentId,
                lecturerId,
                studentId == null ? List.of() : representedClassYears(studentId));
    }

    /** The class years this student represents (D17); empty for every enrolment without the flag. */
    private List<CurrentUser.ClassYear> representedClassYears(Long studentId) {
        return enrollmentRepository.findByStudentIdAndClassRepresentativeTrueAndActiveTrue(studentId)
                .stream()
                .map(AppUserDetailsService::classYear)
                .toList();
    }

    private static CurrentUser.ClassYear classYear(StudentEnrollment enrollment) {
        ClassAcademicYear classYear = enrollment.getClassAcademicYear();
        return new CurrentUser.ClassYear(
                classYear.getId(),
                classYear.getSchoolClass().getName() + " - "
                        + classYear.getAcademicYear().getName());
    }

    private static UsernameNotFoundException invalidCredentials() {
        return new UsernameNotFoundException("Invalid username or password");
    }
}