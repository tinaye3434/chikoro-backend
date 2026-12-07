package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StudentRequest;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.repository.UserRepository;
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

    public StudentService(
            StudentRepository studentRepository,
            UserRepository userRepository,
            SchoolRepository schoolRepository) {
        super(studentRepository, "Student");
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.schoolRepository = schoolRepository;
    }

    @Transactional
    public ResourceResponse create(StudentRequest request) {
        String email = normalizedEmail(request.email());
        ensureEmailAvailable(email, null);
        ensureUserAvailable(request.userId(), null);
        Student student = new Student();
        student.setStudentNumber(generateStudentNumber());
        return save(student, request, email);
    }

    @Transactional
    public ResourceResponse update(Long id, StudentRequest request) {
        Student student = requireActive(id);
        String email = normalizedEmail(request.email());
        ensureEmailAvailable(email, student);
        ensureUserAvailable(request.userId(), student);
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
        student.setSchool(require(schoolRepository, request.schoolId(), "School"));
        student.setUser(require(userRepository, request.userId(), "User"));
        return toResponse(studentRepository.save(student));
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
