package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StaffRequest;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.entity.Staff;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.StaffRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.security.SessionCampus;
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
    private final UserService users;

    public StaffService(
            StaffRepository staffRepository,
            UserRepository userRepository,
            SchoolRepository schoolRepository,
            UserService users) {
        super(staffRepository, "Staff");
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.schoolRepository = schoolRepository;
        this.users = users;
    }

    @Transactional
    public ResourceResponse create(StaffRequest request) {
        if (request.userId() != null) {
            ensureUserAvailable(request.userId(), null);
        }
        return save(new Staff(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, StaffRequest request) {
        Staff staff = requireActive(id);
        if (request.userId() != null) {
            ensureUserAvailable(request.userId(), staff);
        }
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
        staff.setSchool(school(staff, request.schoolId()));
        staff.setUser(user(staff, request));
        return toResponse(staffRepository.save(staff));
    }

    /**
     * The account the staff member signs in with (D22): the one `userId` names, or a new one provisioned
     * on the staff member's campus when the API creates the record itself. An edit that names no account
     * keeps the one the person already has. Every `StaffType` gets the `LECTURER` account the import
     * already hands out (D20) - a non-teaching role would be its own decision and migration.
     */
    private User user(Staff staff, StaffRequest request) {
        if (request.userId() != null) {
            return require(userRepository, request.userId(), "User");
        }
        if (staff.getUser() != null) {
            return staff.getUser();
        }
        Long userId = users.createPersonAccount(
                request.firstName(), request.lastName(), RoleEnum.LECTURER, staff.getSchool().getId());
        return require(userRepository, userId, "User");
    }

    /** A school office writes its own staff; an office above a school names the campus (D19, T1c). */
    private School school(Staff staff, Long requestedSchoolId) {
        String refusal = "A school office writes its own staff";
        SessionCampus.requireOwn(
                staff.getSchool() == null ? null : staff.getSchool().getId(), refusal);
        Long schoolId = SessionCampus.resolve(requestedSchoolId, refusal);
        if (schoolId == null) {
            throw new BusinessValidationException("A staff member needs a school");
        }
        return require(schoolRepository, schoolId, "School");
    }

    @Override
    protected ResourceResponse toResponse(Staff staff) {
        return EntityMapper.map(staff);
    }
}
