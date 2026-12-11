package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.ZoneRequest;
import com.schoolmanagementsystem.entity.Zone;
import com.schoolmanagementsystem.service.ZoneService;
import java.util.Set;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The zonal offices (decision D12). Written by {@code NATIONAL_ADMIN} only, per {@code SecurityConfig}. */
@RestController
@RequestMapping("/api/zones")
public class ZoneController extends BaseCrudController<Zone, ZoneRequest, ResourceResponse> {
    private final ZoneService zoneService;

    public ZoneController(ZoneService zoneService) {
        super(zoneService);
        this.zoneService = zoneService;
    }

    @Override protected ResourceResponse createResource(ZoneRequest request) { return zoneService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, ZoneRequest request) { return zoneService.update(id, request); }
    @Override protected Set<String> sortableFields() { return sortableFields("name", "status"); }
}
