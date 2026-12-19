package com.smarthire.service;

import com.smarthire.dto.ApplicationDtos;
import com.smarthire.dto.CompanyDtos;
import com.smarthire.dto.PageResponse;
import com.smarthire.dto.RecruiterDtos;
import com.smarthire.entity.Company;
import com.smarthire.entity.Job;
import com.smarthire.entity.RecruiterProfile;
import com.smarthire.entity.User;
import com.smarthire.entity.enums.ApplicationStatus;
import com.smarthire.entity.enums.InterviewStatus;
import com.smarthire.entity.enums.JobStatus;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.mapper.SmartHireMapper;
import com.smarthire.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class CompanyAndRecruiterService {

    private final CompanyRepository companyRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final UserRepository userRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final InterviewRepository interviewRepository;
    private final NotificationService notificationService;
    private final SmartHireMapper mapper;

    @Transactional(readOnly = true)
    public List<CompanyDtos.CompanyDto> getTopCompanies() {
        return companyRepository.findTop8ByOrderByVerifiedDescCreatedAtDesc()
                .stream()
                .map(c -> mapper.toCompanyDto(c, jobRepository.countByCompanyIdAndStatus(c.getId(), JobStatus.ACTIVE)))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<CompanyDtos.CompanyDto> getCompanies(String search, int page, int size) {
        Page<Company> result = (search != null && !search.isBlank())
                ? companyRepository.findByNameContainingIgnoreCase(search.trim(), PageRequest.of(page, size))
                : companyRepository.findAll(PageRequest.of(page, size));
        return mapper.toPageResponse(result, c -> mapper.toCompanyDto(c, jobRepository.countByCompanyIdAndStatus(c.getId(), JobStatus.ACTIVE)));
    }

    @Transactional(readOnly = true)
    public CompanyDtos.CompanyDto getCompanyById(Long id) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Company not found"));
        return mapper.toCompanyDto(company, jobRepository.countByCompanyIdAndStatus(company.getId(), JobStatus.ACTIVE));
    }

    @Transactional(readOnly = true)
    public RecruiterDtos.RecruiterProfileDto getRecruiterProfile(Long userId) {
        RecruiterProfile rp = recruiterProfileRepository.findDetailedByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));
        long activeJobs = rp.getCompany() != null
                ? jobRepository.countByCompanyIdAndStatus(rp.getCompany().getId(), JobStatus.ACTIVE)
                : 0L;
        return mapper.toRecruiterProfileDto(rp, activeJobs);
    }

    @Transactional
    public RecruiterDtos.RecruiterProfileDto updateRecruiterProfile(Long userId, RecruiterDtos.UpdateRecruiterProfileRequest req) {
        RecruiterProfile rp = recruiterProfileRepository.findDetailedByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));
        User user = rp.getUser();
        if (req.fullName() != null && !req.fullName().isBlank()) user.setFullName(req.fullName().trim());
        if (req.phone() != null) user.setPhone(req.phone().trim());
        userRepository.save(user);

        if (req.designation() != null) rp.setDesignation(req.designation().trim());
        if (req.department() != null) rp.setDepartment(req.department().trim());
        if (req.bio() != null) rp.setBio(req.bio().trim());
        if (req.linkedinUrl() != null) rp.setLinkedinUrl(req.linkedinUrl().trim());

        RecruiterProfile saved = recruiterProfileRepository.save(rp);
        long activeJobs = saved.getCompany() != null
                ? jobRepository.countByCompanyIdAndStatus(saved.getCompany().getId(), JobStatus.ACTIVE)
                : 0L;
        return mapper.toRecruiterProfileDto(saved, activeJobs);
    }

    @Transactional
    public CompanyDtos.CompanyDto updateRecruiterCompany(Long userId, CompanyDtos.UpdateCompanyRequest req) {
        RecruiterProfile rp = recruiterProfileRepository.findDetailedByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));
        Company company = rp.getCompany();
        if (company == null) {
            company = Company.builder()
                    .name(req.name().trim())
                    .slug(generateUniqueSlug(req.name().trim()))
                    .verified(false)
                    .build();
        } else {
            company.setName(req.name().trim());
        }
        company.setIndustry(req.industry() != null ? req.industry().trim() : null);
        company.setCompanySize(req.companySize() != null ? req.companySize().trim() : null);
        company.setWebsite(req.website() != null ? req.website().trim() : null);
        company.setHrEmail(req.hrEmail() != null && !req.hrEmail().isBlank() ? req.hrEmail().trim() : null);
        company.setHeadquarters(req.headquarters() != null ? req.headquarters().trim() : null);
        company.setDescription(req.description() != null ? req.description().trim() : null);
        company.setLogoUrl(req.logoUrl() != null ? req.logoUrl().trim() : null);
        company.setFoundedYear(req.foundedYear());

        Company savedCompany = companyRepository.save(company);
        if (rp.getCompany() == null) {
            rp.setCompany(savedCompany);
            recruiterProfileRepository.save(rp);
        }
        long activeJobs = jobRepository.countByCompanyIdAndStatus(savedCompany.getId(), JobStatus.ACTIVE);
        return mapper.toCompanyDto(savedCompany, activeJobs);
    }

    @Transactional(readOnly = true)
    public RecruiterDtos.RecruiterDashboardDto getRecruiterDashboard(Long userId) {
        RecruiterProfile rp = recruiterProfileRepository.findDetailedByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));

        RecruiterDtos.RecruiterProfileDto profileDto = getRecruiterProfile(userId);
        List<Job> myJobs = jobRepository.findByRecruiterProfileId(rp.getId());
        long activeJobsCount = jobRepository.countByRecruiterProfileIdAndStatus(rp.getId(), JobStatus.ACTIVE);
        long totalApplicants = applicationRepository.countByJobRecruiterProfileId(rp.getId());
        long shortlistedCount = applicationRepository.countByJobRecruiterProfileIdAndStatus(rp.getId(), ApplicationStatus.SHORTLISTED)
                + applicationRepository.countByJobRecruiterProfileIdAndStatus(rp.getId(), ApplicationStatus.SELECTED);
        long interviewsCount = interviewRepository.countByApplicationJobRecruiterProfileIdAndStatusIn(
                rp.getId(), List.of(InterviewStatus.SCHEDULED, InterviewStatus.RESCHEDULED));
        long unreadNotifications = notificationService.getUnreadCount(userId);

        List<RecruiterDtos.JobPerformanceDto> jobPerf = myJobs.stream()
                .map(j -> new RecruiterDtos.JobPerformanceDto(
                        j.getId(),
                        j.getTitle(),
                        j.getStatus().name(),
                        j.getViewsCount(),
                        applicationRepository.countByJobId(j.getId())
                ))
                .toList();

        List<ApplicationDtos.ApplicationDto> recentApps = applicationRepository
                .findTop5ByJobRecruiterProfileIdOrderByAppliedAtDesc(rp.getId())
                .stream()
                .map(mapper::toApplicationDto)
                .toList();

        return new RecruiterDtos.RecruiterDashboardDto(
                profileDto,
                activeJobsCount,
                myJobs.size(),
                totalApplicants,
                shortlistedCount,
                interviewsCount,
                unreadNotifications,
                jobPerf,
                recentApps
        );
    }

    private String generateUniqueSlug(String name) {
        String base = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("[^\\w\\s-]", "")
                .trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[-\\s]+", "-");
        if (base.isEmpty()) base = "company";
        String candidate = base;
        int i = 1;
        while (companyRepository.existsBySlug(candidate)) {
            candidate = base + "-" + (++i);
        }
        return candidate;
    }
}
