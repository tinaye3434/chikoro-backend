package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.LecturerRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.Lecturer;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.LecturerRepository;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedEmail;
import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class LecturerService extends BaseCrudService<Lecturer, ResourceResponse> {
    private final LecturerRepository lecturerRepository;
    private final UserRepository userRepository;
    private final SchoolRepository schoolRepository;

    public LecturerService(
            LecturerRepository lecturerRepository,
            UserRepository userRepository,
            SchoolRepository schoolRepository) {
        super(lecturerRepository, "Lecturer");
        this.lecturerRepository = lecturerRepository;
        this.userRepository = userRepository;
        this.schoolRepository = schoolRepository;
    }

    @Transactional
    public ResourceResponse create(LecturerRequest request) {
        ensureUserAvailable(request.userId(), null);
        return save(new Lecturer(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, LecturerRequest request) {
        Lecturer lecturer = requireActive(id);
        ensureUserAvailable(request.userId(), lecturer);
        return save(lecturer, request);
    }

    private void ensureUserAvailable(Long userId, Lecturer current) {
        if ((current == null || !current.getUser().getId().equals(userId))
                && lecturerRepository.existsByUserId(userId)) {
            throw new ConflictException("User already belongs to a lecturer");
        }
    }

    private ResourceResponse save(Lecturer lecturer, LecturerRequest request) {
        lecturer.setFirstName(normalizedText(request.firstName()));
        lecturer.setLastName(normalizedText(request.lastName()));
        lecturer.setGender(request.gender());
        lecturer.setEmail(normalizedEmail(request.email()));
        lecturer.setPhoneNumber(request.phoneNumber());
        lecturer.setUser(require(userRepository, request.userId(), "User"));
        lecturer.setSchool(require(schoolRepository, request.schoolId(), "School"));
        return toResponse(lecturerRepository.save(lecturer));
    }

    @Override
    protected ResourceResponse toResponse(Lecturer lecturer) {
        return EntityMapper.map(lecturer);
    }
}
