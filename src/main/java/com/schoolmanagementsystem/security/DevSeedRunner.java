package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.entity.Zone;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.enums.StatusEnum;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.repository.ZoneRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/**
 * The {@code dev} profile companion of {@link RolesBootstrap} (decision D15): one working login per role
 * of the seven-role model, so every column of the writer matrix in {@code SecurityConfig} can actually be
 * tried in the SPA - including the two narrow ones, which is why the lecturer and the class
 * representative exist as separate demo accounts (D16). It only ever runs under {@code dev}:
 * {@code mvn spring-boot:run} activates that profile, a packaged jar does not, so these public passwords
 * cannot reach a deployment.
 *
 * <p>The national office is seeded like the system one - carrying neither a zone nor a school - because
 * that is the invariant {@code UserService} enforces for the API as well: only a zonal account belongs to
 * a zone and only a school-level one to a school (decision D12).
 *
 * <p>It also creates the one zone and one school the demo accounts hang off ({@code Demo Zone},
 * {@code Demo Campus}). Everything is idempotent per username: a second boot adds nothing, and an account
 * an operator has since renamed or deleted is not resurrected.
 *
 * <p>Accounts are configured as {@code username:password} (see {@code application-dev.properties}); an
 * empty value seeds nothing for that role.
 */
@Component
@Profile("dev")
@Order(2)
public class DevSeedRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DevSeedRunner.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ZoneRepository zoneRepository;
    private final SchoolRepository schoolRepository;
    private final PasswordEncoder passwordEncoder;
    private final String zoneName;
    private final String schoolName;
    private final String nationalAdmin;
    private final String zonalAdmin;
    private final String schoolAdmin;
    private final String lecturer;
    private final String student;
    private final String classRep;

    public DevSeedRunner(
            UserRepository userRepository,
            RoleRepository roleRepository,
            ZoneRepository zoneRepository,
            SchoolRepository schoolRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.zone-name:}") String zoneName,
            @Value("${app.seed.school-name:}") String schoolName,
            @Value("${app.seed.national-admin:}") String nationalAdmin,
            @Value("${app.seed.zonal-admin:}") String zonalAdmin,
            @Value("${app.seed.school-admin:}") String schoolAdmin,
            @Value("${app.seed.lecturer:}") String lecturer,
            @Value("${app.seed.student:}") String student,
            @Value("${app.seed.class-rep:}") String classRep) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.zoneRepository = zoneRepository;
        this.schoolRepository = schoolRepository;
        this.passwordEncoder = passwordEncoder;
        this.zoneName = zoneName;
        this.schoolName = schoolName;
        this.nationalAdmin = nationalAdmin;
        this.zonalAdmin = zonalAdmin;
        this.schoolAdmin = schoolAdmin;
        this.lecturer = lecturer;
        this.student = student;
        this.classRep = classRep;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!StringUtils.hasText(nationalAdmin) && !StringUtils.hasText(zonalAdmin)
                && !StringUtils.hasText(schoolAdmin)
                && !StringUtils.hasText(lecturer) && !StringUtils.hasText(student)
                && !StringUtils.hasText(classRep)) {
            return;
        }
        Zone zone = ensureZone();
        School school = ensureSchool(zone);
        seed(RoleEnum.NATIONAL_ADMIN, nationalAdmin, null, null);
        seed(RoleEnum.ZONAL_ADMIN, zonalAdmin, zone, null);
        seed(RoleEnum.SCHOOL_ADMIN, schoolAdmin, null, school);
        seed(RoleEnum.LECTURER, lecturer, null, school);
        seed(RoleEnum.CLASS_REP, classRep, null, school);
        seed(RoleEnum.STUDENT, student, null, school);
    }

    /** The zone every demo account hangs off; created once, then reused by name. */
    private Zone ensureZone() {
        String name = StringUtils.hasText(zoneName) ? zoneName.trim() : "Demo Zone";
        return zoneRepository.findFirstByNameIgnoreCaseAndActiveTrue(name).orElseGet(() -> {
            Zone created = new Zone();
            created.setName(name);
            created.setStatus(StatusEnum.ACTIVE);
            log.info("Seeded zone '{}'", name);
            return zoneRepository.save(created);
        });
    }

    /** The school the school-level demo accounts belong to, inside that zone. */
    private School ensureSchool(Zone zone) {
        String name = StringUtils.hasText(schoolName) ? schoolName.trim() : "Demo Campus";
        return schoolRepository.findFirstByNameIgnoreCaseAndActiveTrue(name).orElseGet(() -> {
            School created = new School();
            created.setName(name);
            created.setStatus(StatusEnum.ACTIVE);
            created.setZone(zone);
            log.info("Seeded school '{}' in zone '{}'", name, zone.getName());
            return schoolRepository.save(created);
        });
    }

    /**
     * Creates one login if its {@code username:password} is configured and the username is still free.
     * The zonal account carries the zone, every account below it carries the school, and the national one
     * carries neither - the invariant {@code UserService} enforces for the API (decision D12).
     */
    private void seed(RoleEnum role, String spec, Zone zone, School school) {
        if (!StringUtils.hasText(spec)) {
            return;
        }
        int separator = spec.indexOf(':');
        if (separator < 1 || separator == spec.length() - 1) {
            log.warn("Skipping the {} seed: expected 'username:password' but got '{}'",
                    role.name(), spec);
            return;
        }
        String username = spec.substring(0, separator).trim();
        String password = spec.substring(separator + 1);
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            return;
        }
        Role entity = roleRepository.findByNameIgnoreCase(role.name()).orElseThrow();
        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(entity);
        user.setZone(zone);
        user.setSchool(school);
        userRepository.save(user);
        log.info("Seeded {} login '{}'", role.name(), username);
    }
}