package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.service.SchoolService;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The zone-to-school mapping (decision D21): one command outside the school CRUD save, because the
 * national office may move a school into a zone although the school row itself stays the zonal
 * office's.
 *
 * <p>{@code PUT /api/zones/{zoneId}/schools/{schoolId}} has no body: the two ids are the whole request
 * and the answer is the updated school's {@code ResourceResponse}. The column is
 * {@code WriteArea.ZONE_SCHOOLS}, read by {@code SecurityConfig} before {@code /api/zones/**}. The
 * command is idempotent: a school that is already there is answered, not refused.
 */
@RestController
@RequestMapping("/api/zones/{zoneId}/schools")
public class ZoneSchoolController {
    private final SchoolService schoolService;

    public ZoneSchoolController(SchoolService schoolService) {
        this.schoolService = schoolService;
    }

    @PutMapping("/{schoolId}")
    public ResourceResponse assign(@PathVariable Long zoneId, @PathVariable Long schoolId) {
        return schoolService.assignZone(zoneId, schoolId);
    }
}
