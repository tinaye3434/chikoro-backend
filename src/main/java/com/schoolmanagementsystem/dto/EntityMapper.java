package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.entity.*;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class EntityMapper {
    private EntityMapper() {}

    public static Audit audit(BaseEntity entity) {
        return new Audit(entity.getCreatedAt(), entity.getUpdatedAt(), entity.isActive());
    }

    public static Reference ref(Long id, String label) {
        return new Reference(id, label);
    }

    public static ResourceResponse map(BaseEntity value) {
        if (value instanceof Zone zone) {
            return response(
                    zone.getId(), "zone", zone,
                    "name", zone.getName(),
                    "email", zone.getEmail(),
                    "phoneNumber", zone.getPhoneNumber(),
                    "address", zone.getAddress(),
                    "status", zone.getStatus());
        }
        if (value instanceof School school) {
            return response(
                    school.getId(), "school", school,
                    "name", school.getName(),
                    "email", school.getEmail(),
                    "phoneNumber", school.getPhoneNumber(),
                    "address", school.getAddress(),
                    "status", school.getStatus(),
                    "zone", school.getZone() == null ? null
                            : ref(school.getZone().getId(), school.getZone().getName()));
        }
        if (value instanceof Role role) {
            return response(role.getId(), "role", role, "name", role.getName());
        }
        if (value instanceof User user) {
            return response(
                    user.getId(), "user", user,
                    "username", user.getUsername(),
                    "role", ref(user.getRole().getId(), user.getRole().getName()),
                    "zone", user.getZone() == null ? null
                            : ref(user.getZone().getId(), user.getZone().getName()),
                    "school", user.getSchool() == null ? null
                            : ref(user.getSchool().getId(), user.getSchool().getName()));
        }
        if (value instanceof AcademicYear year) {
            return response(
                    year.getId(), "academicYear", year,
                    "name", year.getName(),
                    "startDate", year.getStartDate(),
                    "endDate", year.getEndDate());
        }
        if (value instanceof Term term) {
            return response(
                    term.getId(), "term", term,
                    "name", term.getName(),
                    "termNumber", term.getTermNumber(),
                    "startDate", term.getStartDate(),
                    "endDate", term.getEndDate(),
                    "academicYear", ref(
                            term.getAcademicYear().getId(), term.getAcademicYear().getName()));
        }
        if (value instanceof Programme programme) {
            return response(
                    programme.getId(), "programme", programme,
                    "code", programme.getCode(),
                    "name", programme.getName(),
                    "durationYears", programme.getDurationYears());
        }
        if (value instanceof Course course) {
            return response(
                    course.getId(), "course", course,
                    "code", course.getCode(),
                    "name", course.getName());
        }
        if (value instanceof SchoolClass schoolClass) {
            return response(
                    schoolClass.getId(), "schoolClass", schoolClass,
                    "name", schoolClass.getName(),
                    "school", ref(
                            schoolClass.getSchool().getId(), schoolClass.getSchool().getName()),
                    "programme", ref(
                            schoolClass.getProgramme().getId(), schoolClass.getProgramme().getName()),
                    "startAcademicYear", ref(
                            schoolClass.getStartAcademicYear().getId(),
                            schoolClass.getStartAcademicYear().getName()),
                    "endAcademicYear", ref(
                            schoolClass.getEndAcademicYear().getId(),
                            schoolClass.getEndAcademicYear().getName()));
        }
        if (value instanceof ClassAcademicYear classYear) {
            return response(
                    classYear.getId(), "classAcademicYear", classYear,
                    "schoolClass", ref(
                            classYear.getSchoolClass().getId(),
                            classYear.getSchoolClass().getName()),
                    "academicYear", ref(
                            classYear.getAcademicYear().getId(),
                            classYear.getAcademicYear().getName()));
        }
        if (value instanceof Staff staff) {
            return response(
                    staff.getId(), "staff", staff,
                    "firstName", staff.getFirstName(),
                    "lastName", staff.getLastName(),
                    "gender", staff.getGender(),
                    "email", staff.getEmail(),
                    "phoneNumber", staff.getPhoneNumber(),
                    "type", staff.getType(),
                    "user", ref(staff.getUser().getId(), staff.getUser().getUsername()),
                    "school", ref(staff.getSchool().getId(), staff.getSchool().getName()));
        }
        if (value instanceof Student student) {
            return response(
                    student.getId(), "student", student,
                    "firstName", student.getFirstName(),
                    "surname", student.getSurname(),
                    "email", student.getEmail(),
                    "studentNumber", student.getStudentNumber(),
                    "address", student.getAddress(),
                    "phoneNumber", student.getPhoneNumber(),
                    "user", ref(student.getUser().getId(), student.getUser().getUsername()),
                    "school", ref(student.getSchool().getId(), student.getSchool().getName()));
        }
        if (value instanceof StudentEnrollment enrollment) {
            return response(
                    enrollment.getId(), "studentEnrollment", enrollment,
                    "student", ref(
                            enrollment.getStudent().getId(),
                            enrollment.getStudent().getStudentNumber()),
                    "classAcademicYear", ref(
                            enrollment.getClassAcademicYear().getId(),
                            enrollment.getClassAcademicYear().getSchoolClass().getName()),
                    "studyYear", enrollment.getStudyYear(),
                    "enrollmentDate", enrollment.getEnrollmentDate(),
                    "status", enrollment.getStatus(),
                    "classRepresentative", enrollment.isClassRepresentative());
        }
        if (value instanceof ClassCourse classCourse) {
            String lecturerName = classCourse.getLecturer().getFirstName()
                    + " " + classCourse.getLecturer().getLastName();
            return response(
                    classCourse.getId(), "classCourse", classCourse,
                    "classAcademicYear", ref(
                            classCourse.getClassAcademicYear().getId(),
                            classCourse.getClassAcademicYear().getSchoolClass().getName()),
                    "course", ref(
                            classCourse.getCourse().getId(), classCourse.getCourse().getName()),
                    "lecturer", ref(classCourse.getLecturer().getId(), lecturerName));
        }
        if (value instanceof AttendanceSession session) {
            return response(
                    session.getId(), "attendanceSession", session,
                    "classCourse", ref(
                            session.getClassCourse().getId(),
                            session.getClassCourse().getCourse().getName()),
                    "term", ref(session.getTerm().getId(), session.getTerm().getName()),
                    "sessionDate", session.getSessionDate());
        }
        if (value instanceof AttendanceRecord record) {
            return response(
                    record.getId(), "attendanceRecord", record,
                    "attendanceSessionId", record.getAttendanceSession().getId(),
                    "student", ref(
                            record.getStudent().getId(), record.getStudent().getStudentNumber()),
                    "present", record.getStatus());
        }
        if (value instanceof CourseworkResult result) {
            return response(
                    result.getId(), "courseworkResult", result,
                    "student", ref(
                            result.getStudent().getId(), result.getStudent().getStudentNumber()),
                    "classCourseId", result.getClassCourse().getId(),
                    "term", ref(result.getTerm().getId(), result.getTerm().getName()),
                    "mark", result.getMark(),
                    "maxMark", result.getMaxMark(),
                    "status", result.getStatus());
        }
        if (value instanceof AnnualExamResult result) {
            return response(
                    result.getId(), "annualExamResult", result,
                    "student", ref(
                            result.getStudent().getId(), result.getStudent().getStudentNumber()),
                    "classCourseId", result.getClassCourse().getId(),
                    "mark", result.getMark(),
                    "maxMark", result.getMaxMark(),
                    "status", result.getStatus());
        }
        if (value instanceof FeeType feeType) {
            return response(
                    feeType.getId(), "feeType", feeType,
                    "code", feeType.getCode(),
                    "name", feeType.getName());
        }
        if (value instanceof FeeStructure feeStructure) {
            return response(
                    feeStructure.getId(), "feeStructure", feeStructure,
                    "feeType", ref(
                            feeStructure.getFeeType().getId(), feeStructure.getFeeType().getName()),
                    "amount", feeStructure.getAmount(),
                    "currency", feeStructure.getCurrency());
        }
        if (value instanceof Payment payment) {
            return response(
                    payment.getId(), "payment", payment,
                    "invoiceId", payment.getInvoice().getId(),
                    "school", ref(
                            payment.getSchool().getId(), payment.getSchool().getName()),
                    "amount", payment.getAmount(),
                    "receiptNumber", payment.getReceiptNumber(),
                    "status", payment.getStatus(),
                    "currency", payment.getInvoice().getCurrency());
        }
        if (value instanceof InvoiceItem item) {
            return response(
                    item.getId(), "invoiceItem", item,
                    "invoiceId", item.getInvoice().getId(),
                    "feeType", ref(item.getFeeType().getId(), item.getFeeType().getName()),
                    "amount", item.getAmount());
        }
        throw new IllegalArgumentException("Unsupported entity: " + value.getClass().getName());
    }

    public static InvoiceResponse invoice(Invoice invoice) {
        List<InvoiceItemResponse> items = invoice.getItems().stream()
                .filter(BaseEntity::isActive)
                .map(item -> new InvoiceItemResponse(
                        item.getId(),
                        ref(item.getFeeType().getId(), item.getFeeType().getName()),
                        item.getAmount()))
                .toList();
        return new InvoiceResponse(
                invoice.getId(),
                invoice.getInvoiceNumber(),
                ref(invoice.getSchool().getId(), invoice.getSchool().getName()),
                ref(invoice.getStudent().getId(), invoice.getStudent().getStudentNumber()),
                ref(invoice.getTerm().getId(), invoice.getTerm().getName()),
                invoice.getCurrency(),
                invoice.getTotalAmount(),
                invoice.getAmountPaid(),
                invoice.getBalance(),
                invoice.getStatus(),
                items,
                audit(invoice));
    }

    private static Map<String, Object> fields(Object... values) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (int index = 0; index < values.length; index += 2) {
            result.put((String) values[index], values[index + 1]);
        }
        return result;
    }

    private static ResourceResponse response(
            Long id, String type, BaseEntity entity, Object... values) {
        return new ResourceResponse(id, type, fields(values), audit(entity));
    }
}
