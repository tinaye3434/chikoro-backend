package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.entity.ClassAssignment;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.repository.StaffRepository;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.repository.TermRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import java.util.List;
import java.time.LocalDate;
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
 * {@code students} or {@code staff} row it belongs to, and the classes it represents (D17, D24). Those
 * ids are what the self-service screens filter by, and they are resolved here once per login rather than
 * on every request, so the session stays the only place a controller has to look.
 */
@Service
public class AppUserDetailsService implements UserDetailsService {
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final StaffRepository staffRepository;
    private final ClassAssignmentRepository assignmentRepository;
    private final TermRepository termRepository;

    public AppUserDetailsService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            StaffRepository staffRepository,
            ClassAssignmentRepository assignmentRepository, TermRepository termRepository) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.assignmentRepository = assignmentRepository;
        this.termRepository = termRepository;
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
        Long staffId = staffRepository.findByUserIdAndActiveTrue(user.getId())
                .map(staff -> staff.getId())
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
                staffId,
                studentId == null ? List.of() : representedClasses(studentId));
    }

    /** The classes this student represents (D17); empty for every enrolment without the flag. */
    private List<CurrentUser.RepresentedClass> representedClasses(Long studentId) {
        LocalDate today = LocalDate.now();
        Term term = termRepository
                .findFirstByActiveTrueAndStartDateLessThanEqualAndEndDateGreaterThanEqualOrderByStartDateDescIdAsc(today, today)
                .orElse(null);
        if (term == null) {
            return List.of();
        }
        return assignmentRepository
                .findRepresentedByStudentOn(studentId, today)
                .stream()
                .map(assignment -> representedClass(assignment, term))
                .toList();
    }

    /** D24: the class id plus "Class - Academic year", the label a class representative picks from. */
    private static CurrentUser.RepresentedClass representedClass(ClassAssignment placement, Term term) {
        return new CurrentUser.RepresentedClass(
                placement.getId(),
                placement.getSchoolClass().getId(),
                placement.getSchoolClass().getName(),
                term.getId(),
                term.getName());
    }

    private static UsernameNotFoundException invalidCredentials() {
        return new UsernameNotFoundException("Invalid username or password");
    }
}
