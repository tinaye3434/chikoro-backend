package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StudentRequest;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.security.SessionCampus;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedEmail;
import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class StudentService extends BaseCrudService<Student, ResourceResponse> {
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final SchoolRepository schoolRepository;
    private final UserService users;

    public StudentService(
            StudentRepository studentRepository,
            UserRepository userRepository,
            SchoolRepository schoolRepository,
            UserService users) {
        super(studentRepository, "Student");
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.schoolRepository = schoolRepository;
        this.users = users;
    }

    @Transactional
    public ResourceResponse create(StudentRequest request) {
        String email = normalizedEmail(request.email());
        ensureEmailAvailable(email, null);
        if (request.userId() != null) {
            ensureUserAvailable(request.userId(), null);
        }
        Student student = new Student();
        student.setStudentNumber(generateStudentNumber());
        return save(student, request, email);
    }

    @Transactional
    public ResourceResponse update(Long id, StudentRequest request) {
        Student student = requireActive(id);
        String email = normalizedEmail(request.email());
        ensureEmailAvailable(email, student);
        if (request.userId() != null) {
            ensureUserAvailable(request.userId(), student);
        }
        return save(student, request, email);
    }

    private void ensureEmailAvailable(String email, Student current) {
        if ((current == null || !current.getEmail().equalsIgnoreCase(email))
                && studentRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Student email already exists");
        }
    }

    private void ensureUserAvailable(Long userId, Student current) {
        if ((current == null || !current.getUser().getId().equals(userId))
                && studentRepository.existsByUserId(userId)) {
            throw new ConflictException("User already belongs to a student");
        }
    }

    private ResourceResponse save(Student student, StudentRequest request, String email) {
        student.setFirstName(normalizedText(request.firstName()));
        student.setSurname(normalizedText(request.surname()));
        student.setEmail(email);
        student.setAddress(request.address());
        student.setPhoneNumber(request.phoneNumber());
        student.setSchool(school(student, request.schoolId()));
        student.setUser(user(student, request));
        return toResponse(studentRepository.save(student));
    }

    /**
     * The account the student signs in with (D22): the one `userId` names, or a new one provisioned on
     * the student's campus when the API creates the record itself. An edit that names no account keeps
     * the one the student already has. The campus comes first, so a refused write provisions nothing.
     */
    private User user(Student student, StudentRequest request) {
        if (request.userId() != null) {
            return require(userRepository, request.userId(), "User");
        }
        if (student.getUser() != null) {
            return student.getUser();
        }
        Long userId = users.createPersonAccount(
                request.firstName(), request.surname(), RoleEnum.STUDENT, student.getSchool().getId());
        return require(userRepository, userId, "User");
    }

    /** A school office writes its own students; an office above a school names the campus (D19, T1c). */
    private School school(Student student, Long requestedSchoolId) {
        String refusal = "A school office writes its own students";
        SessionCampus.requireOwn(
                student.getSchool() == null ? null : student.getSchool().getId(), refusal);
        Long schoolId = SessionCampus.resolve(requestedSchoolId, refusal);
        if (schoolId == null) {
            throw new BusinessValidationException("A student needs a school");
        }
        return require(schoolRepository, schoolId, "School");
    }

    private String generateStudentNumber() {
        String number;
        do {
            number = "STU-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (studentRepository.existsByStudentNumber(number));
        return number;
    }

    @Override
    protected ResourceResponse toResponse(Student student) {
        return EntityMapper.map(student);
    }
}
