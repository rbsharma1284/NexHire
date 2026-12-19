package com.smarthire.dto;

import com.smarthire.entity.enums.EmploymentType;
import com.smarthire.entity.enums.ExperienceLevel;
import com.smarthire.entity.enums.JobStatus;
import com.smarthire.entity.enums.WorkMode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class JobDtos {

    public record JobSkillDto(
            String name,
            Boolean required
    ) {}

    public record JobDto(
            Long id,
            String title,
            String description,
            String responsibilities,
            String requirements,
            String location,
            WorkMode workMode,
            EmploymentType employmentType,
            ExperienceLevel experienceLevel,
            Integer minExperienceYears,
            Integer maxExperienceYears,
            BigDecimal salaryMin,
            BigDecimal salaryMax,
            String currency,
            Integer openings,
            BigDecimal minCgpa,
            Integer eligibleGradYear,
            LocalDate deadline,
            JobStatus status,
            Long viewsCount,
            long applicantsCount,
            String externalApplyUrl,
            String sourceType,
            CompanyDtos.CompanyDto company,
            Long recruiterId,
            String recruiterName,
            List<JobSkillDto> skills,
            Integer matchPercentage,
            List<String> matchedSkills,
            List<String> missingSkills,
            Boolean eligible,
            String eligibilityReason,
            Boolean saved,
            Boolean applied,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public record CreateOrUpdateJobRequest(
            @NotBlank(message = "Job title is required") String title,
            @NotBlank(message = "Description is required") String description,
            String responsibilities,
            String requirements,
            @NotBlank(message = "Location is required") String location,
            @NotNull(message = "Work mode is required") WorkMode workMode,
            @NotNull(message = "Employment type is required") EmploymentType employmentType,
            @NotNull(message = "Experience level is required") ExperienceLevel experienceLevel,
            Integer minExperienceYears,
            Integer maxExperienceYears,
            BigDecimal salaryMin,
            BigDecimal salaryMax,
            String currency,
            Integer openings,
            BigDecimal minCgpa,
            Integer eligibleGradYear,
            LocalDate deadline,
            JobStatus status,
            String externalApplyUrl,
            List<JobSkillDto> skills
    ) {}
}
