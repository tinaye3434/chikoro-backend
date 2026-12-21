package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.exception.ForbiddenException;
import java.util.Objects;
import java.util.Optional;

/**
 * The campus a school-office write belongs to (T1c, second slice): the school of the signed-in account,
 * read from the session and never from the payload, because a request body cannot say who is asking.
 *
 * <p>Every school-level write names a school somewhere - in the body of a student, a staff member, a
 * school class or an account, or by school name in an import row. A school office's answers are its own
 * campus: omitting the school is fine (the session supplies it) and naming another campus is a
 * {@code 403} rather than a silently replaced field. Copying the payload would let the school office of one
 * campus write rows into another just by editing a number.
 *
 * <p>An office without a school of its own - the super, national and zonal administrators - keeps naming
 * the campus it writes to, and a call with no session at all (a test, the dev seed, the importer's own
 * transaction) falls back to the requested id, exactly as {@link CurrentUsers} does for delegated
 * provisioning (D14).
 */
public final class SessionCampus {
    private SessionCampus() {}

    /**
     * The school of the signed-in account. Empty for an office above a school, and for a test principal
     * that carries authorities only.
     */
    public static Optional<Long> own() {
        return CurrentUsers.principal()
                .map(CurrentUser::schoolId)
                .filter(Objects::nonNull);
    }

    /**
     * The school a write is for: the session's own school whenever the account has one, otherwise the
     * requested id as given.
     *
     * @param requested the id the payload (or the import row) named, {@code null} when it named none
     * @param refusal the {@code 403} message of the resource being written, spoken from the office's
     *     point of view ("A school office writes its own students")
     * @return the id the write must use, which is never {@code null} for a school office
     */
    public static Long resolve(Long requested, String refusal) {
        Long own = own().orElse(null);
        if (own == null) {
            return requested;
        }
        if (requested != null && !requested.equals(own)) {
            throw new ForbiddenException(refusal);
        }
        return own;
    }

    /**
     * Refuses a write to a row that already belongs to another campus: a school office must not re-home a
     * neighbour's record with an edit that simply leaves the school out of the body.
     *
     * @param currentSchoolId the school the row already has, {@code null} for a row being created
     * @param refusal the same {@code 403} message {@link #resolve} uses for this resource
     */
    public static void requireOwn(Long currentSchoolId, String refusal) {
        Long own = own().orElse(null);
        if (own == null || currentSchoolId == null || own.equals(currentSchoolId)) {
            return;
        }
        throw new ForbiddenException(refusal);
    }
}
