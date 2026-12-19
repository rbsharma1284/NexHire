package com.smarthire.dto;

import com.smarthire.entity.enums.ApplicationStatus;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class ApplicationDtos {

    public record ApplyJobRequest(
            @NotNull(message = "Job ID is required") Long jobId,
            Long resumeId,
            String coverLetter
    ) {}

    public record UpdateApplicationStatusRequest(
            @NotNull(message = "Status is required") ApplicationStatus status,
            String recruiterNotes
    ) {}

    public record CandidateSummaryDto(
            Long studentProfileId,
            Long userId,
            String fullName,
            String email,
            String phone,
            String headline,
            String university,
            String degree,
            Integer graduationYear,
            BigDecimal cgpa,
            String location,
            BigDecimal experienceYears,
            String linkedinUrl,
            String githubUrl,
            String portfolioUrl,
            List<String> skills
    ) {}

    public record ApplicationDto(
            Long id,
            Long jobId,
            String jobTitle,
            String jobLocation,
            String companyName,
            String companyLogoUrl,
            String employmentType,
            String workMode,
            ApplicationStatus status,
            Integer matchScore,
            String coverLetter,
            String recruiterNotes,
            Long resumeId,
            String resumeFileName,
            CandidateSummaryDto candidate,
            LocalDateTime appliedAt,
            LocalDateTime updatedAt
    ) {}
}
