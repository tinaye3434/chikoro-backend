package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.DashboardResponse;
import com.schoolmanagementsystem.dto.DashboardResponse.Metric;
import com.schoolmanagementsystem.dto.DashboardResponse.Row;
import com.schoolmanagementsystem.dto.DashboardResponse.Section;
import com.schoolmanagementsystem.dto.Reference;
import com.schoolmanagementsystem.entity.ClassAssignment;
import com.schoolmanagementsystem.entity.FeeType;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.entity.Zone;
import com.schoolmanagementsystem.enums.CurrencyEnum;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.enums.StaffType;
import com.schoolmanagementsystem.enums.StatusEnum;
import com.schoolmanagementsystem.exception.ForbiddenException;
import com.schoolmanagementsystem.repository.ClassAssignmentRepository;
import com.schoolmanagementsystem.repository.StaffRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.security.CurrentUsers;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {
    private static final int ROW_LIMIT = 5;
    private static final String LIVE_CAMPUS = " s.active = true and s.status = :status ";

    private final EntityManager em;
    private final UserRepository users;
    private final StaffRepository staff;
    private final StudentRepository students;
    private final ClassAssignmentRepository assignments;

    public DashboardService(EntityManager em, UserRepository users, StaffRepository staff,
            StudentRepository students, ClassAssignmentRepository assignments) {
        this.em = em;
        this.users = users;
        this.staff = staff;
        this.students = students;
        this.assignments = assignments;
    }

    @Transactional(readOnly = true)
    public DashboardResponse snapshot() {
        var principal = CurrentUsers.principal().orElseThrow(DashboardService::unavailableAccount);
        User account = users.findByIdAndActiveTrue(principal.id())
                .filter(user -> user.getRole().isActive()
                        && RoleEnum.find(user.getRole().getName()).orElse(null) == principal.role())
                .orElseThrow(DashboardService::unavailableAccount);
        LocalDate today = LocalDate.now();
        Term term = query("""
                select t from Term t join fetch t.academicYear y
                where t.active = true and y.active = true and :today between t.startDate and t.endDate
                order by t.startDate desc, t.id
                """, Term.class, Map.of("today", today)).setMaxResults(1).getResultList()
                .stream().findFirst().orElse(null);
        View view = new View(principal.role(), term);
        switch (principal.role()) {
            case SUPER_ADMIN -> system(view);
            case NATIONAL_ADMIN -> national(view);
            case ZONAL_ADMIN -> zonal(view, account.getZone());
            case SCHOOL_ADMIN -> campus(view, account.getSchool());
            case LECTURER -> lecturer(view, account.getId(), today);
            case CLASS_REP -> representative(view, account.getId(), today);
            case STUDENT -> student(view, account.getId(), today);
        }
        return view.response();
    }

    private static ForbiddenException unavailableAccount() {
        return new ForbiddenException("Dashboard is unavailable for this account");
    }

    private void system(View view) {
        view.scope = "All campuses";
        view.metric("Zones", count("select count(z) from Zone z where z.active = true", Map.of()));
        view.metric("Campuses", count("select count(s) from School s where" + LIVE_CAMPUS, activeCampus()));
        view.metric("Active accounts", count("select count(u) from User u where u.active = true and u.role.active = true", Map.of()));
        missingSchoolAdmins(view, null);
    }

    private void national(View view) {
        view.scope = "National office";
        view.metric("Zones", count("select count(z) from Zone z where z.active = true", Map.of()));
        view.metric("Campuses", count("select count(s) from School s where" + LIVE_CAMPUS, activeCampus()));
        view.metric("Active students", count("""
                select count(p) from Student p join p.school s where p.active = true and
                """ + LIVE_CAMPUS, activeCampus()));
        view.section("Zones at a glance", "No active zones", rows("""
                select z.name, count(distinct s.id), count(p.id) from Zone z
                left join School s on s.zone = z and s.active = true and s.status = :status
                left join Student p on p.school = s and p.active = true
                where z.active = true
                group by z.id, z.name order by count(p.id) desc, z.name, z.id
                """, activeCampus()).stream()
                .map(r -> new Row((String) r[0], r[1] + " campuses · " + r[2] + " students", null, (Long) r[2]))
                .toList());
        List<Row> missing = new ArrayList<>();
        for (CurrencyEnum currency : CurrencyEnum.values()) {
            if (missing.size() == ROW_LIMIT) break;
            query("""
                    select f from FeeType f where f.active = true and not exists (
                        select p.id from FeeStructure p where p.feeType = f and p.active = true
                          and p.currency = :currency)
                    order by f.name, f.id
                    """, FeeType.class, Map.of("currency", currency))
                    .setMaxResults(ROW_LIMIT - missing.size()).getResultList()
                    .forEach(f -> missing.add(new Row(f.getName(), currency + " price missing")));
        }
        view.section("Price list gaps", "Every active fee type has a price in each currency", missing);
    }

    private void zonal(View view, Zone zone) {
        view.scope = "No zone assigned";
        if (zone == null || !zone.isActive()) return;
        view.scope = zone.getName();
        Map<String, Object> params = Map.of("zone", zone.getId(), "status", StatusEnum.ACTIVE);
        view.metric("Campuses", count("select count(s) from School s where" + LIVE_CAMPUS
                + "and s.zone.id = :zone", params));
        view.metric("Active students", count("""
                select count(p) from Student p join p.school s where p.active = true and
                """ + LIVE_CAMPUS + "and s.zone.id = :zone", params));
        view.section("Schools in your zone", "No active schools in this zone", rows("""
                select s.name, count(p.id) from School s
                left join Student p on p.school = s and p.active = true
                where
                """ + LIVE_CAMPUS + """
                  and s.zone.id = :zone group by s.id, s.name order by count(p.id) desc, s.name, s.id
                """, params).stream().map(r -> new Row((String) r[0], r[1] + " students", null, (Long) r[1])).toList());
        missingSchoolAdmins(view, zone.getId());
    }

    private void missingSchoolAdmins(View view, Long zoneId) {
        String zoneFilter = zoneId == null ? "" : " and s.zone.id = :zone ";
        Map<String, Object> params = zoneId == null ? activeCampus()
                : Map.of("zone", zoneId, "status", StatusEnum.ACTIVE);
        view.section("Schools without a school admin", "Every active school has an active school admin",
                query("select s.name from School s where" + LIVE_CAMPUS + zoneFilter + """
                    and not exists (select u.id from User u where u.school = s and u.active = true
                      and u.role.active = true and u.role.name = 'SCHOOL_ADMIN')
                    order by s.name, s.id
                    """, String.class, params).setMaxResults(ROW_LIMIT).getResultList().stream()
                .map(name -> new Row(name, "School admin needed")).toList());
    }

    private void campus(View view, School school) {
        view.scope = "No campus assigned";
        if (!active(school)) return;
        view.scope = school.getName();
        Map<String, Object> params = Map.of("scope", school.getId());
        view.metric("Active students", count("""
                select count(p) from Student p where p.active = true and p.school.id = :scope
                """, params));
        view.metric("Classes", count("""
                select count(c) from SchoolClass c where c.active = true and c.school.id = :scope
                """, params));
        String reviewScope = """
                from ProgressionDecision d join d.sourceEnrollment y join y.student p
                where d.active = true and y.active = true and y.programmeEnrollment.active = true
                  and p.active = true and p.school.id = :scope and d.status = REVIEW_REQUIRED
                """;
        view.metric("Progression reviews", count("select count(d) " + reviewScope, params));
        view.section("Progression reviews", "No progression decisions need review",
                rows("select p.firstName, p.surname, y.academicYear.name " + reviewScope
                        + " order by d.updatedAt desc, d.id desc", params).stream()
                        .map(r -> new Row(r[0] + " " + r[1], r[2] + " · Review required")).toList());
        view.section("Recent enrollments", "No enrollments at this campus yet", rows("""
                select p.firstName, p.surname, e.programme.name from ProgrammeEnrollment e join e.student p
                where e.active = true and e.programme.active = true and p.active = true and p.school.id = :scope
                order by e.createdAt desc, e.id desc
                """, params).stream().map(r -> new Row(r[0] + " " + r[1], (String) r[2])).toList());
        balances(view, "i.school.id = :scope and i.student.school.id = :scope", school.getId());
    }

    private void lecturer(View view, Long userId, LocalDate today) {
        view.scope = "No teaching profile assigned";
        var lecturer = staff.findByUserIdAndActiveTrue(userId)
                .filter(member -> member.getType() == StaffType.LECTURER && active(member.getSchool()))
                .orElse(null);
        if (lecturer == null) return;
        view.scope = lecturer.getSchool().getName();
        if (view.term == null) return;
        Map<String, Object> params = Map.of("term", view.term.getId(), "lecturer", lecturer.getId(),
                "campus", lecturer.getSchool().getId());
        String offeringScope = """
                from ClassCourse o where o.active = true and o.course.active = true and o.schoolClass.active = true
                  and o.term.id = :term and o.lecturer.id = :lecturer and o.schoolClass.school.id = :campus
                """;
        view.metric("Current offerings", count("select count(o) " + offeringScope, params));
        view.section("Current offerings", "No courses assigned this term",
                rows("select o.course.name, o.schoolClass.name " + offeringScope
                        + " order by o.course.name, o.schoolClass.name, o.id", params).stream()
                        .map(r -> new Row((String) r[0], (String) r[1])).toList());
        registers(view, "o.lecturer.id = :assigned", lecturer.getId(), lecturer.getSchool().getId(), today);
    }

    private void representative(View view, Long userId, LocalDate today) {
        view.scope = "No class assigned";
        Student student = linkedStudent(userId);
        if (student == null) return;
        ClassAssignment assignment = assignments.findRepresentedByStudentOn(student.getId(), today)
                .stream().filter(a -> a.getSchoolClass().isActive()
                        && a.getSchoolClass().getSchool().getId().equals(student.getSchool().getId()))
                .findFirst().orElse(null);
        if (assignment == null) return;
        view.scope = student.getSchool().getName();
        view.metric("Current class", assignment.getSchoolClass().getName());
        if (view.term != null) {
            registers(view, "o.schoolClass.id = :assigned and s.sessionDate >= :assignedSince",
                    assignment.getSchoolClass().getId(), student.getSchool().getId(), today, assignment.getStartsOn());
        }
    }

    private void registers(View view, String restriction, Long assigned, Long campusId, LocalDate today) {
        registers(view, restriction, assigned, campusId, today, null);
    }

    private void registers(View view, String restriction, Long assigned, Long campusId,
            LocalDate today, LocalDate assignedSince) {
        var params = new HashMap<String, Object>(
                Map.of("term", view.term.getId(), "today", today, "assigned", assigned, "campus", campusId));
        if (assignedSince != null) params.put("assignedSince", assignedSince);
        view.section("Registers to complete", "All scheduled registers are up to date", rows("""
                select s.id, o.course.name, o.schoolClass.name, s.sessionDate, count(distinct p.id)
                from AttendanceSession s join s.classCourse o
                join StudentEnrollment y on y.academicYear = o.term.academicYear
                join y.student p
                join ClassAssignment a on a.programmeEnrollment = y.programmeEnrollment
                where s.active = true and o.active = true and o.course.active = true and o.schoolClass.active = true
                  and o.term.id = :term and s.sessionDate <= :today
                  and o.schoolClass.school.id = :campus and p.school.id = :campus and p.active = true
                  and y.active = true and y.enrollmentDate <= s.sessionDate and y.programmeEnrollment.active = true
                  and a.active = true and a.schoolClass = o.schoolClass and a.startsOn <= s.sessionDate
                  and (a.endsOn is null or a.endsOn > s.sessionDate)
                  and not exists (select r.id from AttendanceRecord r where r.attendanceSession = s
                    and r.student = p and r.active = true)
                  and
                """ + restriction + "\n" + """
                group by s.id, o.course.name, o.schoolClass.name, s.sessionDate
                order by s.sessionDate desc, s.id desc
                """, params).stream()
                .map(r -> new Row(r[1] + " · " + r[2], r[3] + " · " + r[4] + " unmarked", (Long) r[0]))
                .toList());
    }

    private void student(View view, Long userId, LocalDate today) {
        view.scope = "No student profile assigned";
        Student student = linkedStudent(userId);
        if (student == null) return;
        view.scope = student.getSchool().getName();
        Map<String, Object> params = Map.of("scope", student.getId());
        StudentEnrollment year = query("""
                select y from StudentEnrollment y join fetch y.programmeEnrollment e join fetch y.programme
                where y.active = true and y.student.id = :scope and e.active = true and y.programme.active = true
                  and y.enrollmentDate <= :today
                order by y.academicYear.startDate desc, y.id desc
                """, StudentEnrollment.class, Map.of("scope", student.getId(), "today", today))
                .setMaxResults(1).getResultList().stream().findFirst().orElse(null);
        if (year != null) {
            var enrollment = year.getProgrammeEnrollment();
            if (enrollment.getEndedOn() == null || enrollment.getEndedOn().isAfter(today)) {
                assignments.findAt(enrollment.getId(), today)
                        .filter(a -> a.getSchoolClass().isActive()
                                && a.getSchoolClass().getSchool().getId().equals(student.getSchool().getId()))
                        .ifPresent(a -> view.metric("Current class", a.getSchoolClass().getName()));
            }
            view.metric("Programme", year.getProgramme().getName());
            view.metric("Study level", year.getStudyYear());
        }
        view.section("Recent annual results", "No annual results recorded", rows("""
                select r.course.name, r.mark, r.maxMark, r.status, y.academicYear.name
                from AnnualExamResult r join r.studentEnrollment y
                where r.active = true and r.course.active = true and y.active = true
                  and y.programmeEnrollment.active = true and y.student.id = :scope
                order by r.updatedAt desc, r.id desc
                """, params).stream()
                .map(r -> new Row((String) r[0], decimal(r[1]) + " / " + decimal(r[2]) + " · " + r[3] + " · " + r[4]))
                .toList());
        view.section("Recent coursework", "No coursework results recorded", rows("""
                select r.classCourse.course.name, r.mark, r.maxMark, r.status, r.classCourse.term.name
                from CourseworkResult r where r.active = true and r.classCourse.active = true
                  and r.classCourse.course.active = true and r.classCourse.term.active = true
                  and r.student.id = :scope
                order by r.updatedAt desc, r.id desc
                """, params).stream()
                .map(r -> new Row((String) r[0], decimal(r[1]) + " / " + decimal(r[2]) + " · " + r[3] + " · " + r[4]))
                .toList());
        view.section("Progression", "No progression decisions recorded", rows("""
                select y.academicYear.name, d.status from ProgressionDecision d join d.sourceEnrollment y
                where d.active = true and y.active = true and y.programmeEnrollment.active = true
                  and y.student.id = :scope order by y.academicYear.startDate desc, d.id desc
                """, params).stream().map(r -> new Row((String) r[0], statusText(r[1]))).toList());
        balances(view, "i.student.id = :scope", student.getId());
    }

    private void balances(View view, String scope, Long id) {
        List<Object[]> totals = rows("""
                select i.currency, sum(i.balance) from Invoice i
                where i.active = true and i.student.active = true and i.balance > 0 and
                """ + scope + " group by i.currency order by i.currency", Map.of("scope", id));
        if (totals.isEmpty()) view.metric("Outstanding fees", "None");
        totals.forEach(r -> view.metric("Outstanding fees · " + r[0], ((BigDecimal) r[1]).toPlainString()));
    }

    private Student linkedStudent(Long userId) {
        return students.findByUserIdAndActiveTrue(userId).filter(s -> active(s.getSchool())).orElse(null);
    }

    private static boolean active(School school) {
        return school != null && school.isActive() && school.getStatus() == StatusEnum.ACTIVE;
    }

    private static Map<String, Object> activeCampus() {
        return Map.of("status", StatusEnum.ACTIVE);
    }

    private static String decimal(Object value) {
        return ((BigDecimal) value).stripTrailingZeros().toPlainString();
    }

    private static String statusText(Object status) {
        String text = status.toString().toLowerCase(Locale.ROOT).replace('_', ' ');
        return Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }

    private <T> TypedQuery<T> query(String jpql, Class<T> type, Map<String, Object> params) {
        var query = em.createQuery(jpql, type);
        params.forEach(query::setParameter);
        return query;
    }

    private long count(String jpql, Map<String, Object> params) {
        return query(jpql, Long.class, params).getSingleResult();
    }

    private List<Object[]> rows(String jpql, Map<String, Object> params) {
        return query(jpql, Object[].class, params).setMaxResults(ROW_LIMIT).getResultList();
    }

    private static final class View {
        private final RoleEnum role;
        private final Term term;
        private final List<Metric> metrics = new ArrayList<>();
        private final List<Section> sections = new ArrayList<>();
        private String scope;

        private View(RoleEnum role, Term term) {
            this.role = role;
            this.term = term;
        }

        private void metric(String label, Object value) {
            metrics.add(new Metric(label, value.toString()));
        }

        private void section(String title, String emptyMessage, List<Row> rows) {
            sections.add(new Section(title, emptyMessage, rows));
        }

        private DashboardResponse response() {
            Reference reference = term == null ? null : new Reference(term.getId(),
                    term.getName() + " · " + term.getAcademicYear().getName());
            return new DashboardResponse(role, scope, reference, List.copyOf(metrics), List.copyOf(sections));
        }
    }
}
