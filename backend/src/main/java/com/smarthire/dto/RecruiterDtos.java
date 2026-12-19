package com.smarthire.dto;

import java.util.List;

public class RecruiterDtos {

    public record RecruiterProfileDto(
            Long id,
            Long userId,
            String fullName,
            String email,
            String phone,
            String designation,
            String department,
            String bio,
            String linkedinUrl,
            Boolean verified,
            CompanyDtos.CompanyDto company
    ) {}

    public record UpdateRecruiterProfileRequest(
            String fullName,
            String phone,
            String designation,
            String department,
            String bio,
            String linkedinUrl
    ) {}

    public record JobPerformanceDto(
            Long jobId,
            String title,
            String status,
            long viewsCount,
            long applicantsCount
    ) {}

    public record RecruiterDashboardDto(
            RecruiterProfileDto profile,
            long activeJobsCount,
            long totalJobsCount,
            long totalApplicants,
            long shortlistedCount,
            long scheduledInterviewsCount,
            long unreadNotifications,
            List<JobPerformanceDto> jobPerformance,
            List<ApplicationDtos.ApplicationDto> recentApplications
    ) {}
}
