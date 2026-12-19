package com.smarthire.dto;

import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class StudentDtos {

    public record EducationDto(
            Long id,
            @NotBlank(message = "Institution is required") String institution,
            @NotBlank(message = "Degree is required") String degree,
            String fieldOfStudy,
            Integer startYear,
            Integer endYear,
            String grade
    ) {}

    public record ExperienceDto(
            Long id,
            @NotBlank(message = "Job title is required") String title,
            @NotBlank(message = "Company name is required") String companyName,
            String location,
            String startDate,
            String endDate,
            Boolean currentlyWorking,
            String description
    ) {}

    public record ResumeDto(
            Long id,
            String fileName,
            String fileType,
            Long fileSize,
            List<String> parsedSkills,
            String parsedEducation,
            String parsedSummary,
            Boolean isDefault,
            LocalDateTime uploadedAt
    ) {}

    public record StudentProfileDto(
            Long id,
            Long userId,
            String fullName,
            String email,
            String phone,
            String headline,
            String bio,
            String university,
            String degree,
            String fieldOfStudy,
            Integer graduationYear,
            BigDecimal cgpa,
            String location,
            BigDecimal experienceYears,
            String portfolioUrl,
            String linkedinUrl,
            String githubUrl,
            Boolean openToWork,
            Integer profileCompletion,
            List<String> skills,
            List<EducationDto> educations,
            List<ExperienceDto> experiences,
            List<ResumeDto> resumes
    ) {}

    public record UpdateStudentProfileRequest(
            String fullName,
            String phone,
            String headline,
            String bio,
            String university,
            String degree,
            String fieldOfStudy,
            Integer graduationYear,
            BigDecimal cgpa,
            String location,
            BigDecimal experienceYears,
            String portfolioUrl,
            String linkedinUrl,
            String githubUrl,
            Boolean openToWork,
            List<String> skills,
            List<EducationDto> educations,
            List<ExperienceDto> experiences
    ) {}

    public record StudentDashboardDto(
            StudentProfileDto profile,
            long totalApplications,
            long shortlistedCount,
            long interviewCount,
            long savedJobsCount,
            long unreadNotifications,
            List<ApplicationDtos.ApplicationDto> recentApplications,
            List<InterviewDtos.InterviewDto> upcomingInterviews,
            List<JobDtos.JobDto> recommendedJobs,
            List<JobDtos.JobDto> savedJobs,
            List<JobDtos.JobDto> recentlyViewedJobs
    ) {}
}
