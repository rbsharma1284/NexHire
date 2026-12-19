package com.smarthire.controller;

import com.smarthire.dto.FeatureDtos;
import com.smarthire.dto.JobDtos;
import com.smarthire.dto.PageResponse;
import com.smarthire.entity.enums.EmploymentType;
import com.smarthire.entity.enums.ExperienceLevel;
import com.smarthire.entity.enums.WorkMode;
import com.smarthire.service.InterviewPrepService;
import com.smarthire.service.JobService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/jobs")
@RequiredArgsConstructor
public class JobController {

    private final JobService jobService;
    private final InterviewPrepService interviewPrepService;

    @GetMapping
    public ResponseEntity<PageResponse<JobDtos.JobDto>> searchJobs(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String skill,
            @RequestParam(required = false) WorkMode workMode,
            @RequestParam(required = false) EmploymentType employmentType,
            @RequestParam(required = false) ExperienceLevel experienceLevel,
            @RequestParam(required = false) BigDecimal minSalary,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size,
            @RequestParam(defaultValue = "latest") String sortBy
    ) {
        return ResponseEntity.ok(jobService.searchJobs(
                keyword, location, skill, workMode, employmentType, experienceLevel, minSalary, page, size, sortBy));
    }

    @GetMapping("/featured")
    public ResponseEntity<List<JobDtos.JobDto>> getFeaturedJobs() {
        return ResponseEntity.ok(jobService.getFeaturedJobs());
    }

    @GetMapping("/{id}")
    public ResponseEntity<JobDtos.JobDto> getJobDetails(@PathVariable Long id) {
        return ResponseEntity.ok(jobService.getJobDetails(id));
    }

    @GetMapping("/{id}/interview-prep")
    public ResponseEntity<FeatureDtos.InterviewPrepResponse> getInterviewPrep(@PathVariable Long id) {
        return ResponseEntity.ok(interviewPrepService.getPrepForJob(id));
    }
}
