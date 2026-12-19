package com.smarthire.dto;

import com.smarthire.entity.enums.ReportStatus;
import com.smarthire.entity.enums.ReportTargetType;
import com.smarthire.entity.enums.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class AdminDtos {

    public record PublicStatsDto(
            long totalJobs,
            long totalCompanies,
            long totalStudents,
            long totalApplications
    ) {}

    public record MonthlyTrendPoint(
            String label,
            long users,
            long jobs,
            long applications
    ) {}

    public record AdminDashboardDto(
            long totalUsers,
            long totalStudents,
            long totalRecruiters,
            long activeJobs,
            long totalJobs,
            long totalCompanies,
            long totalApplications,
            long scheduledInterviews,
            long openReports,
            Map<String, Long> applicationStatusBreakdown,
            Map<String, Long> jobTypeBreakdown,
            List<MonthlyTrendPoint> monthlyTrends
    ) {}

    public record AdminUserDto(
            Long id,
            String fullName,
            String email,
            String phone,
            Role role,
            Boolean active,
            LocalDateTime createdAt
    ) {}

    public record ReportContentRequest(
            @NotNull(message = "Target type is required") ReportTargetType targetType,
            @NotNull(message = "Target ID is required") Long targetId,
            @NotBlank(message = "Reason is required") String reason,
            String details
    ) {}

    public record ReportedContentDto(
            Long id,
            Long reporterUserId,
            String reporterName,
            ReportTargetType targetType,
            Long targetId,
            String targetSummary,
            String reason,
            String details,
            ReportStatus status,
            String adminNotes,
            LocalDateTime createdAt,
            LocalDateTime resolvedAt
    ) {}

    public record ResolveReportRequest(
            @NotNull(message = "Status is required") ReportStatus status,
            String adminNotes
    ) {}
}
