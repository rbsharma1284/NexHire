package com.smarthire.controller;

import com.smarthire.dto.*;
import com.smarthire.entity.enums.JobStatus;
import com.smarthire.entity.enums.ReportStatus;
import com.smarthire.entity.enums.Role;
import com.smarthire.security.SecurityUtils;
import com.smarthire.service.AdminService;
import com.smarthire.service.ExternalJobSyncService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final ExternalJobSyncService externalJobSyncService;

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDtos.AdminDashboardDto> getDashboard() {
        return ResponseEntity.ok(adminService.getDashboard());
    }

    @GetMapping("/users")
    public ResponseEntity<PageResponse<AdminDtos.AdminUserDto>> listUsers(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(adminService.listUsers(role, search, page, size));
    }

    @PatchMapping("/users/{id}/toggle-active")
    public ResponseEntity<AdminDtos.AdminUserDto> toggleUserActive(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.toggleUserActive(id, SecurityUtils.requireCurrentUserId()));
    }

    @GetMapping("/companies")
    public ResponseEntity<PageResponse<CompanyDtos.CompanyDto>> listCompanies(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(adminService.listCompanies(search, page, size));
    }

    @PatchMapping("/companies/{id}/toggle-verify")
    public ResponseEntity<CompanyDtos.CompanyDto> toggleCompanyVerify(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.toggleCompanyVerified(id));
    }

    @GetMapping("/jobs")
    public ResponseEntity<PageResponse<JobDtos.JobDto>> listJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(adminService.listAllJobs(page, size));
    }

    @PostMapping("/jobs/sync-live")
    public ResponseEntity<ExternalJobSyncService.SyncResult> syncLivePublicJobs() {
        return ResponseEntity.ok(externalJobSyncService.syncLivePublicJobs());
    }

    @PatchMapping("/jobs/{id}/status")
    public ResponseEntity<JobDtos.JobDto> updateJobStatus(
            @PathVariable Long id,
            @RequestParam JobStatus status
    ) {
        return ResponseEntity.ok(adminService.updateJobStatus(id, status));
    }

    @DeleteMapping("/jobs/{id}")
    public ResponseEntity<Map<String, String>> deleteJob(@PathVariable Long id) {
        adminService.deleteJob(id);
        return ResponseEntity.ok(Map.of("message", "Job deleted by admin"));
    }

    @GetMapping("/applications")
    public ResponseEntity<PageResponse<ApplicationDtos.ApplicationDto>> listApplications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(adminService.listAllApplications(page, size));
    }

    @GetMapping("/reports")
    public ResponseEntity<PageResponse<AdminDtos.ReportedContentDto>> listReports(
            @RequestParam(required = false) ReportStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(adminService.listReports(status, page, size));
    }

    @PatchMapping("/reports/{id}")
    public ResponseEntity<AdminDtos.ReportedContentDto> resolveReport(
            @PathVariable Long id,
            @Valid @RequestBody AdminDtos.ResolveReportRequest request
    ) {
        return ResponseEntity.ok(adminService.resolveReport(id, request));
    }
}
