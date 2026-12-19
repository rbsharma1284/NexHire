package com.smarthire.dto;

import com.smarthire.entity.enums.InterviewMode;
import com.smarthire.entity.enums.InterviewStatus;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public class InterviewDtos {

    public record ScheduleInterviewRequest(
            @NotNull(message = "Application ID is required") Long applicationId,
            @NotNull(message = "Scheduled date is required") LocalDate scheduledDate,
            @NotNull(message = "Start time is required") LocalTime startTime,
            Integer durationMinutes,
            @NotNull(message = "Interview mode is required") InterviewMode mode,
            String meetingLink,
            String locationAddress,
            String interviewerName,
            String notes
    ) {}

    public record UpdateInterviewRequest(
            LocalDate scheduledDate,
            LocalTime startTime,
            Integer durationMinutes,
            InterviewMode mode,
            String meetingLink,
            String locationAddress,
            String interviewerName,
            String notes,
            InterviewStatus status
    ) {}

    public record InterviewDto(
            Long id,
            Long applicationId,
            Long jobId,
            String jobTitle,
            String companyName,
            String candidateName,
            String candidateEmail,
            LocalDate scheduledDate,
            LocalTime startTime,
            Integer durationMinutes,
            InterviewMode mode,
            String meetingLink,
            String locationAddress,
            String interviewerName,
            String notes,
            InterviewStatus status,
            LocalDateTime createdAt
    ) {}
}
