package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StaffRequest;
import com.schoolmanagementsystem.entity.Staff;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.StaffRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedEmail;
import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class StaffService extends BaseCrudService<Staff, ResourceResponse> {
    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final SchoolRepository schoolRepository;

    public StaffService(
            StaffRepository staffRepository,
            UserRepository userRepository,
            SchoolRepository schoolRepository) {
        super(staffRepository, "Staff");
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.schoolRepository = schoolRepository;
    }

    @Transactional
    public ResourceResponse create(StaffRequest request) {
        ensureUserAvailable(request.userId(), null);
        return save(new Staff(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, StaffRequest request) {
        Staff staff = requireActive(id);
        ensureUserAvailable(request.userId(), staff);
        return save(staff, request);
    }

    private void ensureUserAvailable(Long userId, Staff current) {
        if ((current == null || !current.getUser().getId().equals(userId))
                && staffRepository.existsByUserId(userId)) {
            throw new ConflictException("User already belongs to a staff member");
        }
    }

    private ResourceResponse save(Staff staff, StaffRequest request) {
        staff.setFirstName(normalizedText(request.firstName()));
        staff.setLastName(normalizedText(request.lastName()));
        staff.setGender(request.gender());
        staff.setEmail(normalizedEmail(request.email()));
        staff.setPhoneNumber(request.phoneNumber());
        staff.setType(request.type());
        staff.setUser(require(userRepository, request.userId(), "User"));
        staff.setSchool(require(schoolRepository, request.schoolId(), "School"));
        return toResponse(staffRepository.save(staff));
    }

    @Override
    protected ResourceResponse toResponse(Staff staff) {
        return EntityMapper.map(staff);
    }
}
