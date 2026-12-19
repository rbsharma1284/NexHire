package com.smarthire.controller;

import com.smarthire.dto.*;
import com.smarthire.security.SecurityUtils;
import com.smarthire.service.ApplicationService;
import com.smarthire.service.AtsAnalyzerService;
import com.smarthire.service.InterviewService;
import com.smarthire.service.JobService;
import com.smarthire.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/student")
@PreAuthorize("hasRole('STUDENT')")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;
    private final JobService jobService;
    private final ApplicationService applicationService;
    private final InterviewService interviewService;
    private final AtsAnalyzerService atsAnalyzerService;

    @GetMapping("/dashboard")
    public ResponseEntity<StudentDtos.StudentDashboardDto> getDashboard() {
        return ResponseEntity.ok(studentService.getDashboard(SecurityUtils.requireCurrentUserId()));
    }

    @GetMapping("/profile")
    public ResponseEntity<StudentDtos.StudentProfileDto> getProfile() {
        return ResponseEntity.ok(studentService.getProfile(SecurityUtils.requireCurrentUserId()));
    }

    @PutMapping("/profile")
    public ResponseEntity<StudentDtos.StudentProfileDto> updateProfile(
            @RequestBody StudentDtos.UpdateStudentProfileRequest request
    ) {
        return ResponseEntity.ok(studentService.updateProfile(SecurityUtils.requireCurrentUserId(), request));
    }

    @PostMapping(value = "/resumes", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<StudentDtos.ResumeDto> uploadResume(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(studentService.uploadResume(SecurityUtils.requireCurrentUserId(), file));
    }

    @PostMapping("/resumes/{id}/confirm-skills")
    public ResponseEntity<StudentDtos.StudentProfileDto> confirmParsedSkills(
            @PathVariable Long id,
            @RequestBody List<String> skills
    ) {
        return ResponseEntity.ok(studentService.confirmParsedSkills(SecurityUtils.requireCurrentUserId(), id, skills));
    }

    @PatchMapping("/resumes/{id}/default")
    public ResponseEntity<StudentDtos.ResumeDto> setDefaultResume(@PathVariable Long id) {
        return ResponseEntity.ok(studentService.setDefaultResume(SecurityUtils.requireCurrentUserId(), id));
    }

    @DeleteMapping("/resumes/{id}")
    public ResponseEntity<Map<String, String>> deleteResume(@PathVariable Long id) {
        studentService.deleteResume(SecurityUtils.requireCurrentUserId(), id);
        return ResponseEntity.ok(Map.of("message", "Resume deleted successfully"));
    }

    @GetMapping("/recommended-jobs")
    public ResponseEntity<List<JobDtos.JobDto>> getRecommendedJobs() {
        return ResponseEntity.ok(jobService.getRecommendedJobs(SecurityUtils.requireCurrentUserId()));
    }

    @GetMapping("/saved-jobs")
    public ResponseEntity<PageResponse<JobDtos.JobDto>> getSavedJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(jobService.getSavedJobs(SecurityUtils.requireCurrentUserId(), page, size));
    }

    @PostMapping("/saved-jobs/{jobId}")
    public ResponseEntity<Map<String, Object>> toggleSaveJob(@PathVariable Long jobId) {
        return ResponseEntity.ok(jobService.toggleSaveJob(SecurityUtils.requireCurrentUserId(), jobId));
    }

    @GetMapping("/recently-viewed")
    public ResponseEntity<List<JobDtos.JobDto>> getRecentlyViewed() {
        return ResponseEntity.ok(jobService.getRecentlyViewedJobs(SecurityUtils.requireCurrentUserId()));
    }

    @PostMapping("/applications")
    public ResponseEntity<ApplicationDtos.ApplicationDto> applyForJob(
            @Valid @RequestBody ApplicationDtos.ApplyJobRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(applicationService.applyForJob(SecurityUtils.requireCurrentUserId(), request));
    }

    @GetMapping("/applications")
    public ResponseEntity<PageResponse<ApplicationDtos.ApplicationDto>> getMyApplications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(applicationService.getStudentApplications(SecurityUtils.requireCurrentUserId(), page, size));
    }

    @GetMapping("/applications/{id}")
    public ResponseEntity<ApplicationDtos.ApplicationDto> getApplicationDetail(@PathVariable Long id) {
        var user = SecurityUtils.requireCurrentUser();
        return ResponseEntity.ok(applicationService.getApplicationDetails(user.getId(), user.getRole(), id));
    }

    @GetMapping("/interviews")
    public ResponseEntity<PageResponse<InterviewDtos.InterviewDto>> getMyInterviews(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(interviewService.getStudentInterviews(SecurityUtils.requireCurrentUserId(), page, size));
    }

    @PostMapping("/ats-analyze")
    public ResponseEntity<FeatureDtos.AtsAnalysisResponse> analyzeAts(
            @Valid @RequestBody FeatureDtos.AtsAnalyzeRequest request
    ) {
        return ResponseEntity.ok(atsAnalyzerService.analyze(SecurityUtils.requireCurrentUserId(), request));
    }
}
