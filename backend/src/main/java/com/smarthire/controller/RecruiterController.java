package com.smarthire.controller;

import com.smarthire.dto.*;
import com.smarthire.entity.enums.ApplicationStatus;
import com.smarthire.security.SecurityUtils;
import com.smarthire.service.ApplicationService;
import com.smarthire.service.CompanyAndRecruiterService;
import com.smarthire.service.EmailService;
import com.smarthire.service.InterviewService;
import com.smarthire.service.JobService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/recruiter")
@PreAuthorize("hasRole('RECRUITER')")
@RequiredArgsConstructor
public class RecruiterController {

    private final CompanyAndRecruiterService recruiterService;
    private final JobService jobService;
    private final ApplicationService applicationService;
    private final InterviewService interviewService;
    private final EmailService emailService;

    @GetMapping("/dashboard")
    public ResponseEntity<RecruiterDtos.RecruiterDashboardDto> getDashboard() {
        return ResponseEntity.ok(recruiterService.getRecruiterDashboard(SecurityUtils.requireCurrentUserId()));
    }

    @GetMapping("/profile")
    public ResponseEntity<RecruiterDtos.RecruiterProfileDto> getProfile() {
        return ResponseEntity.ok(recruiterService.getRecruiterProfile(SecurityUtils.requireCurrentUserId()));
    }

    @PutMapping("/profile")
    public ResponseEntity<RecruiterDtos.RecruiterProfileDto> updateProfile(
            @RequestBody RecruiterDtos.UpdateRecruiterProfileRequest request
    ) {
        return ResponseEntity.ok(recruiterService.updateRecruiterProfile(SecurityUtils.requireCurrentUserId(), request));
    }

    @PutMapping("/company")
    public ResponseEntity<CompanyDtos.CompanyDto> updateCompany(
            @Valid @RequestBody CompanyDtos.UpdateCompanyRequest request
    ) {
        return ResponseEntity.ok(recruiterService.updateRecruiterCompany(SecurityUtils.requireCurrentUserId(), request));
    }

    @PostMapping("/company/test-email")
    public ResponseEntity<Map<String, Object>> sendTestEmail() {
        var profile = recruiterService.getRecruiterProfile(SecurityUtils.requireCurrentUserId());
        String target = (profile.company() != null && profile.company().hrEmail() != null && !profile.company().hrEmail().isBlank())
                ? profile.company().hrEmail()
                : profile.email();
        boolean ready = emailService.isSmtpReady();
        boolean sent = ready && emailService.sendSmtpTestEmail(target);
        String message = !ready
                ? "SMTP is currently disabled or credentials are missing in backend/.env (MAIL_ENABLED=true, MAIL_USERNAME, MAIL_PASSWORD)."
                : sent
                ? "Test email dispatched to " + target
                : "SMTP is enabled, but sending failed. Check backend logs and Gmail App Password.";
        return ResponseEntity.ok(Map.of("smtpReady", ready, "sent", sent, "recipient", target, "message", message));
    }

    @GetMapping("/jobs")
    public ResponseEntity<PageResponse<JobDtos.JobDto>> getMyJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(jobService.getRecruiterJobs(SecurityUtils.requireCurrentUserId(), page, size));
    }

    @PostMapping("/jobs")
    public ResponseEntity<JobDtos.JobDto> createJob(@Valid @RequestBody JobDtos.CreateOrUpdateJobRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(jobService.createJob(SecurityUtils.requireCurrentUserId(), request));
    }

    @PutMapping("/jobs/{id}")
    public ResponseEntity<JobDtos.JobDto> updateJob(
            @PathVariable Long id,
            @Valid @RequestBody JobDtos.CreateOrUpdateJobRequest request
    ) {
        return ResponseEntity.ok(jobService.updateJob(SecurityUtils.requireCurrentUserId(), id, request));
    }

    @DeleteMapping("/jobs/{id}")
    public ResponseEntity<Map<String, String>> deleteJob(@PathVariable Long id) {
        jobService.deleteJob(SecurityUtils.requireCurrentUserId(), id);
        return ResponseEntity.ok(Map.of("message", "Job deleted successfully"));
    }

    @GetMapping("/applicants")
    public ResponseEntity<PageResponse<ApplicationDtos.ApplicationDto>> getApplicants(
            @RequestParam(required = false) Long jobId,
            @RequestParam(required = false) ApplicationStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(applicationService.getRecruiterApplicants(
                SecurityUtils.requireCurrentUserId(), jobId, status, search, page, size));
    }

    @GetMapping("/applicants/{id}")
    public ResponseEntity<ApplicationDtos.ApplicationDto> getApplicantDetail(@PathVariable Long id) {
        var user = SecurityUtils.requireCurrentUser();
        return ResponseEntity.ok(applicationService.getApplicationDetails(user.getId(), user.getRole(), id));
    }

    @PatchMapping("/applicants/{id}/status")
    public ResponseEntity<ApplicationDtos.ApplicationDto> updateApplicantStatus(
            @PathVariable Long id,
            @Valid @RequestBody ApplicationDtos.UpdateApplicationStatusRequest request
    ) {
        return ResponseEntity.ok(applicationService.updateStatus(SecurityUtils.requireCurrentUserId(), id, request));
    }

    @GetMapping("/interviews")
    public ResponseEntity<PageResponse<InterviewDtos.InterviewDto>> getInterviews(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(interviewService.getRecruiterInterviews(SecurityUtils.requireCurrentUserId(), page, size));
    }

    @PostMapping("/interviews")
    public ResponseEntity<InterviewDtos.InterviewDto> scheduleInterview(
            @Valid @RequestBody InterviewDtos.ScheduleInterviewRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(interviewService.scheduleInterview(SecurityUtils.requireCurrentUserId(), request));
    }

    @PatchMapping("/interviews/{id}")
    public ResponseEntity<InterviewDtos.InterviewDto> updateInterview(
            @PathVariable Long id,
            @RequestBody InterviewDtos.UpdateInterviewRequest request
    ) {
        return ResponseEntity.ok(interviewService.updateInterview(SecurityUtils.requireCurrentUserId(), id, request));
    }
}
