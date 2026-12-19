package com.smarthire.service;

import com.smarthire.dto.*;
import com.smarthire.entity.*;
import com.smarthire.entity.enums.*;
import com.smarthire.exception.BadRequestException;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.mapper.SmartHireMapper;
import com.smarthire.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final InterviewRepository interviewRepository;
    private final ReportedContentRepository reportedContentRepository;
    private final SmartHireMapper mapper;

    @Transactional(readOnly = true)
    public AdminDtos.PublicStatsDto getPublicStats() {
        return new AdminDtos.PublicStatsDto(
                jobRepository.countByStatus(JobStatus.ACTIVE),
                companyRepository.count(),
                userRepository.countByRole(Role.STUDENT),
                applicationRepository.count()
        );
    }

    @Transactional(readOnly = true)
    public AdminDtos.AdminDashboardDto getDashboard() {
        long totalUsers = userRepository.count();
        long totalStudents = userRepository.countByRole(Role.STUDENT);
        long totalRecruiters = userRepository.countByRole(Role.RECRUITER);
        long activeJobs = jobRepository.countByStatus(JobStatus.ACTIVE);
        long totalJobs = jobRepository.count();
        long totalCompanies = companyRepository.count();
        long totalApplications = applicationRepository.count();
        long scheduledInterviews = interviewRepository.countByStatusIn(
                List.of(InterviewStatus.SCHEDULED, InterviewStatus.RESCHEDULED));
        long openReports = reportedContentRepository.countByStatus(ReportStatus.OPEN);

        Map<String, Long> appStatusMap = new LinkedHashMap<>();
        for (ApplicationStatus st : ApplicationStatus.values()) {
            appStatusMap.put(st.name(), applicationRepository.countByStatus(st));
        }

        List<Job> allJobs = jobRepository.findAll();
        Map<String, Long> jobTypeMap = new LinkedHashMap<>();
        for (EmploymentType type : EmploymentType.values()) {
            jobTypeMap.put(type.name(), 0L);
        }
        for (Job j : allJobs) {
            jobTypeMap.merge(j.getEmploymentType().name(), 1L, Long::sum);
        }

        List<User> allUsers = userRepository.findAll();
        List<Application> allApps = applicationRepository.findAll();
        List<AdminDtos.MonthlyTrendPoint> trends = new ArrayList<>();
        YearMonth current = YearMonth.now();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            String label = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            long usersCount = allUsers.stream()
                    .filter(u -> u.getCreatedAt() != null && YearMonth.from(u.getCreatedAt()).equals(ym))
                    .count();
            long jobsCount = allJobs.stream()
                    .filter(j -> j.getCreatedAt() != null && YearMonth.from(j.getCreatedAt()).equals(ym))
                    .count();
            long appsCount = allApps.stream()
                    .filter(a -> a.getAppliedAt() != null && YearMonth.from(a.getAppliedAt()).equals(ym))
                    .count();
            trends.add(new AdminDtos.MonthlyTrendPoint(label, usersCount, jobsCount, appsCount));
        }

        return new AdminDtos.AdminDashboardDto(
                totalUsers,
                totalStudents,
                totalRecruiters,
                activeJobs,
                totalJobs,
                totalCompanies,
                totalApplications,
                scheduledInterviews,
                openReports,
                appStatusMap,
                jobTypeMap,
                trends
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminDtos.AdminUserDto> listUsers(Role role, String search, int page, int size) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> users;
        if (search != null && !search.isBlank()) {
            users = userRepository.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                    search.trim(), search.trim(), pageable);
        } else if (role != null) {
            users = userRepository.findByRole(role, pageable);
        } else {
            users = userRepository.findAll(pageable);
        }
        return mapper.toPageResponse(users, mapper::toAdminUser);
    }

    @Transactional
    public AdminDtos.AdminUserDto toggleUserActive(Long targetUserId, Long currentAdminId) {
        if (targetUserId.equals(currentAdminId)) {
            throw new BadRequestException("You cannot deactivate your own admin account.");
        }
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setActive(!Boolean.TRUE.equals(user.getActive()));
        return mapper.toAdminUser(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public PageResponse<CompanyDtos.CompanyDto> listCompanies(String search, int page, int size) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Company> companies = (search != null && !search.isBlank())
                ? companyRepository.findByNameContainingIgnoreCase(search.trim(), pageable)
                : companyRepository.findAll(pageable);
        return mapper.toPageResponse(companies, c -> mapper.toCompanyDto(c, jobRepository.countByCompanyIdAndStatus(c.getId(), JobStatus.ACTIVE)));
    }

    @Transactional
    public CompanyDtos.CompanyDto toggleCompanyVerified(Long companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Company not found"));
        company.setVerified(!Boolean.TRUE.equals(company.getVerified()));
        Company saved = companyRepository.save(company);
        return mapper.toCompanyDto(saved, jobRepository.countByCompanyIdAndStatus(saved.getId(), JobStatus.ACTIVE));
    }

    @Transactional(readOnly = true)
    public PageResponse<JobDtos.JobDto> listAllJobs(int page, int size) {
        Page<Job> jobs = jobRepository.findAll(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return mapper.toPageResponse(jobs, j -> mapper.toJobDto(
                j,
                applicationRepository.countByJobId(j.getId()),
                jobRepository.countByCompanyIdAndStatus(j.getCompany().getId(), JobStatus.ACTIVE),
                null, List.of(), List.of(), true, null, false, false
        ));
    }

    @Transactional
    public JobDtos.JobDto updateJobStatus(Long jobId, JobStatus status) {
        Job job = jobRepository.findDetailedById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        job.setStatus(status);
        Job saved = jobRepository.save(job);
        return mapper.toJobDto(
                saved,
                applicationRepository.countByJobId(saved.getId()),
                jobRepository.countByCompanyIdAndStatus(saved.getCompany().getId(), JobStatus.ACTIVE),
                null, List.of(), List.of(), true, null, false, false
        );
    }

    @Transactional
    public void deleteJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        jobRepository.delete(job);
    }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationDtos.ApplicationDto> listAllApplications(int page, int size) {
        Page<Application> apps = applicationRepository.findAll(
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "appliedAt")));
        return mapper.toPageResponse(apps, mapper::toApplicationDto);
    }

    @Transactional
    public AdminDtos.ReportedContentDto createReport(Long userId, AdminDtos.ReportContentRequest req) {
        User reporter = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        ReportedContent saved = reportedContentRepository.save(ReportedContent.builder()
                .reporter(reporter)
                .targetType(req.targetType())
                .targetId(req.targetId())
                .reason(req.reason().trim())
                .details(req.details() != null ? req.details().trim() : null)
                .status(ReportStatus.OPEN)
                .build());
        return toReportDto(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminDtos.ReportedContentDto> listReports(ReportStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(page, size);
        Page<ReportedContent> reports = (status != null)
                ? reportedContentRepository.findByStatusOrderByCreatedAtDesc(status, pageable)
                : reportedContentRepository.findAllByOrderByCreatedAtDesc(pageable);
        return mapper.toPageResponse(reports, this::toReportDto);
    }

    @Transactional
    public AdminDtos.ReportedContentDto resolveReport(Long reportId, AdminDtos.ResolveReportRequest req) {
        ReportedContent report = reportedContentRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found"));
        report.setStatus(req.status());
        report.setAdminNotes(req.adminNotes());
        report.setResolvedAt(LocalDateTime.now());
        return toReportDto(reportedContentRepository.save(report));
    }

    private AdminDtos.ReportedContentDto toReportDto(ReportedContent rc) {
        String targetSummary = rc.getTargetType().name() + " #" + rc.getTargetId();
        if (rc.getTargetType() == ReportTargetType.JOB) {
            targetSummary = jobRepository.findById(rc.getTargetId())
                    .map(j -> "Job: " + j.getTitle())
                    .orElse(targetSummary);
        } else if (rc.getTargetType() == ReportTargetType.COMPANY) {
            targetSummary = companyRepository.findById(rc.getTargetId())
                    .map(c -> "Company: " + c.getName())
                    .orElse(targetSummary);
        } else if (rc.getTargetType() == ReportTargetType.USER) {
            targetSummary = userRepository.findById(rc.getTargetId())
                    .map(u -> "User: " + u.getFullName())
                    .orElse(targetSummary);
        }
        return new AdminDtos.ReportedContentDto(
                rc.getId(),
                rc.getReporter().getId(),
                rc.getReporter().getFullName(),
                rc.getTargetType(),
                rc.getTargetId(),
                targetSummary,
                rc.getReason(),
                rc.getDetails(),
                rc.getStatus(),
                rc.getAdminNotes(),
                rc.getCreatedAt(),
                rc.getResolvedAt()
        );
    }
}
