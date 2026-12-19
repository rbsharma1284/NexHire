package com.smarthire.service;

import com.smarthire.dto.JobDtos;
import com.smarthire.dto.PageResponse;
import com.smarthire.entity.*;
import com.smarthire.entity.enums.*;
import com.smarthire.exception.BadRequestException;
import com.smarthire.exception.ForbiddenException;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.mapper.SmartHireMapper;
import com.smarthire.repository.*;
import com.smarthire.security.CustomUserDetails;
import com.smarthire.security.SecurityUtils;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class JobService {

    private final JobRepository jobRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final ApplicationRepository applicationRepository;
    private final SavedJobRepository savedJobRepository;
    private final RecentlyViewedJobRepository recentlyViewedJobRepository;
    private final SkillService skillService;
    private final JobMatchService jobMatchService;
    private final SmartHireMapper mapper;

    @Transactional(readOnly = true)
    public PageResponse<JobDtos.JobDto> searchJobs(
            String keyword,
            String location,
            String skill,
            WorkMode workMode,
            EmploymentType employmentType,
            ExperienceLevel experienceLevel,
            BigDecimal minSalary,
            int page,
            int size,
            String sortBy
    ) {
        Sort sort = "salary".equalsIgnoreCase(sortBy)
                ? Sort.by(Sort.Direction.DESC, "salaryMax", "createdAt")
                : Sort.by(Sort.Direction.DESC, "createdAt");

        Pageable pageable = PageRequest.of(page, size, sort);

        Specification<Job> spec = (root, query, cb) -> {
            query.distinct(true);
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), JobStatus.ACTIVE));

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                Join<Job, Company> companyJoin = root.join("company", JoinType.LEFT);
                Join<Job, JobSkill> kwJobSkillJoin = root.join("jobSkills", JoinType.LEFT);
                Join<JobSkill, Skill> kwSkillJoin = kwJobSkillJoin.join("skill", JoinType.LEFT);
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(companyJoin.get("name")), pattern),
                        cb.like(cb.lower(kwSkillJoin.get("name")), pattern)
                ));
            }

            if (location != null && !location.isBlank()) {
                String locPattern = "%" + location.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.like(cb.lower(root.get("location")), locPattern));
            }

            if (skill != null && !skill.isBlank()) {
                String skillPattern = "%" + skill.trim().toLowerCase(Locale.ROOT) + "%";
                Join<Job, JobSkill> jsJoin = root.join("jobSkills", JoinType.INNER);
                Join<JobSkill, Skill> skillJoin = jsJoin.join("skill", JoinType.INNER);
                predicates.add(cb.like(cb.lower(skillJoin.get("name")), skillPattern));
            }

            if (workMode != null) {
                predicates.add(cb.equal(root.get("workMode"), workMode));
            }
            if (employmentType != null) {
                predicates.add(cb.equal(root.get("employmentType"), employmentType));
            }
            if (experienceLevel != null) {
                predicates.add(cb.equal(root.get("experienceLevel"), experienceLevel));
            }
            if (minSalary != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("salaryMax"), minSalary));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Job> jobPage = jobRepository.findAll(spec, pageable);
        StudentProfile currentStudent = resolveCurrentStudent();
        BatchJobLookup lookup = buildLookup(jobPage.getContent(), currentStudent);
        return mapper.toPageResponse(jobPage, job -> enrichJobDtoWithLookup(job, currentStudent, lookup));
    }

    @Transactional(readOnly = true)
    public List<JobDtos.JobDto> getFeaturedJobs() {
        StudentProfile currentStudent = resolveCurrentStudent();
        List<Job> featured = jobRepository.findTop6ByStatusOrderByCreatedAtDesc(JobStatus.ACTIVE);
        BatchJobLookup lookup = buildLookup(featured, currentStudent);
        return featured.stream()
                .map(job -> enrichJobDtoWithLookup(job, currentStudent, lookup))
                .toList();
    }

    @Transactional
    public JobDtos.JobDto getJobDetails(Long jobId) {
        Job job = jobRepository.findDetailedById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        job.setViewsCount(job.getViewsCount() + 1);
        jobRepository.save(job);

        StudentProfile currentStudent = resolveCurrentStudent();
        if (currentStudent != null) {
            RecentlyViewedJob rv = recentlyViewedJobRepository
                    .findByStudentProfileIdAndJobId(currentStudent.getId(), jobId)
                    .orElseGet(() -> RecentlyViewedJob.builder()
                            .studentProfile(currentStudent)
                            .job(job)
                            .build());
            rv.setViewedAt(LocalDateTime.now());
            recentlyViewedJobRepository.save(rv);
        }

        return enrichJobDto(job, currentStudent);
    }

    @Transactional(readOnly = true)
    public List<JobDtos.JobDto> getRecommendedJobs(Long studentUserId) {
        StudentProfile student = studentProfileRepository.findDetailedByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        List<Job> activeJobs = jobRepository.findDetailedByStatusOrderByCreatedAtDesc(JobStatus.ACTIVE);
        BatchJobLookup lookup = buildLookup(activeJobs, student);
        return activeJobs.stream()
                .map(job -> enrichJobDtoWithLookup(job, student, lookup))
                .sorted(Comparator.comparing(JobDtos.JobDto::matchPercentage, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Transactional
    public Map<String, Object> toggleSaveJob(Long studentUserId, Long jobId) {
        StudentProfile student = studentProfileRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));

        Optional<SavedJob> existing = savedJobRepository.findByStudentProfileIdAndJobId(student.getId(), jobId);
        boolean saved;
        if (existing.isPresent()) {
            savedJobRepository.delete(existing.get());
            saved = false;
        } else {
            savedJobRepository.save(SavedJob.builder()
                    .studentProfile(student)
                    .job(job)
                    .build());
            saved = true;
        }
        return Map.of("jobId", jobId, "saved", saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<JobDtos.JobDto> getSavedJobs(Long studentUserId, int page, int size) {
        StudentProfile student = studentProfileRepository.findDetailedByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        Page<SavedJob> savedPage = savedJobRepository.findByStudentProfileIdOrderBySavedAtDesc(
                student.getId(), PageRequest.of(page, size));
        return mapper.toPageResponse(savedPage, sj -> enrichJobDto(sj.getJob(), student));
    }

    @Transactional(readOnly = true)
    public List<JobDtos.JobDto> getRecentlyViewedJobs(Long studentUserId) {
        StudentProfile student = studentProfileRepository.findDetailedByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        return recentlyViewedJobRepository.findTop8ByStudentProfileIdOrderByViewedAtDesc(student.getId())
                .stream()
                .map(rv -> enrichJobDto(rv.getJob(), student))
                .toList();
    }

    @Transactional
    public JobDtos.JobDto createJob(Long recruiterUserId, JobDtos.CreateOrUpdateJobRequest req) {
        RecruiterProfile recruiter = recruiterProfileRepository.findDetailedByUserId(recruiterUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));

        if (recruiter.getCompany() == null) {
            throw new BadRequestException("Please create or complete your Company Profile before posting a job.");
        }

        Job job = Job.builder()
                .recruiterProfile(recruiter)
                .company(recruiter.getCompany())
                .title(req.title().trim())
                .description(req.description().trim())
                .responsibilities(req.responsibilities())
                .requirements(req.requirements())
                .location(req.location().trim())
                .workMode(req.workMode())
                .employmentType(req.employmentType())
                .experienceLevel(req.experienceLevel())
                .minExperienceYears(req.minExperienceYears() != null ? req.minExperienceYears() : 0)
                .maxExperienceYears(req.maxExperienceYears() != null ? req.maxExperienceYears() : 5)
                .salaryMin(req.salaryMin())
                .salaryMax(req.salaryMax())
                .currency(req.currency() != null && !req.currency().isBlank() ? req.currency().trim() : "INR")
                .openings(req.openings() != null && req.openings() > 0 ? req.openings() : 1)
                .minCgpa(req.minCgpa())
                .eligibleGradYear(req.eligibleGradYear())
                .deadline(req.deadline())
                .status(req.status() != null ? req.status() : JobStatus.ACTIVE)
                .externalApplyUrl(req.externalApplyUrl() != null && !req.externalApplyUrl().isBlank() ? req.externalApplyUrl().trim() : null)
                .sourceType(req.externalApplyUrl() != null && !req.externalApplyUrl().isBlank() ? "EXTERNAL_LINK" : "DIRECT")
                .viewsCount(0L)
                .build();

        applyJobSkills(job, req.skills());
        Job saved = jobRepository.save(job);
        return enrichJobDto(saved, null);
    }

    @Transactional
    public JobDtos.JobDto updateJob(Long recruiterUserId, Long jobId, JobDtos.CreateOrUpdateJobRequest req) {
        RecruiterProfile recruiter = recruiterProfileRepository.findDetailedByUserId(recruiterUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));
        Job job = jobRepository.findDetailedById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));

        if (!job.getRecruiterProfile().getId().equals(recruiter.getId())) {
            throw new ForbiddenException("You can only edit your own job postings");
        }

        job.setTitle(req.title().trim());
        job.setDescription(req.description().trim());
        job.setResponsibilities(req.responsibilities());
        job.setRequirements(req.requirements());
        job.setLocation(req.location().trim());
        job.setWorkMode(req.workMode());
        job.setEmploymentType(req.employmentType());
        job.setExperienceLevel(req.experienceLevel());
        if (req.minExperienceYears() != null) job.setMinExperienceYears(req.minExperienceYears());
        if (req.maxExperienceYears() != null) job.setMaxExperienceYears(req.maxExperienceYears());
        job.setSalaryMin(req.salaryMin());
        job.setSalaryMax(req.salaryMax());
        if (req.currency() != null && !req.currency().isBlank()) job.setCurrency(req.currency().trim());
        if (req.openings() != null && req.openings() > 0) job.setOpenings(req.openings());
        job.setMinCgpa(req.minCgpa());
        job.setEligibleGradYear(req.eligibleGradYear());
        job.setDeadline(req.deadline());
        if (req.status() != null) job.setStatus(req.status());
        String cleanUrl = (req.externalApplyUrl() != null && !req.externalApplyUrl().isBlank()) ? req.externalApplyUrl().trim() : null;
        job.setExternalApplyUrl(cleanUrl);
        if (!"LIVE_FEED".equals(job.getSourceType()) && !"MNC_PORTAL".equals(job.getSourceType())) {
            job.setSourceType(cleanUrl != null ? "EXTERNAL_LINK" : "DIRECT");
        }

        if (req.skills() != null) {
            job.getJobSkills().clear();
            jobRepository.flush();
            applyJobSkills(job, req.skills());
        }

        Job saved = jobRepository.save(job);
        return enrichJobDto(saved, null);
    }

    @Transactional
    public void deleteJob(Long recruiterUserId, Long jobId) {
        RecruiterProfile recruiter = recruiterProfileRepository.findByUserId(recruiterUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (!job.getRecruiterProfile().getId().equals(recruiter.getId())) {
            throw new ForbiddenException("You can only delete your own job postings");
        }
        jobRepository.delete(job);
    }

    @Transactional(readOnly = true)
    public PageResponse<JobDtos.JobDto> getRecruiterJobs(Long recruiterUserId, int page, int size) {
        RecruiterProfile recruiter = recruiterProfileRepository.findByUserId(recruiterUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));
        Page<Job> jobs = jobRepository.findByRecruiterProfileIdOrderByCreatedAtDesc(
                recruiter.getId(), PageRequest.of(page, size));
        return mapper.toPageResponse(jobs, job -> enrichJobDto(job, null));
    }

    private void applyJobSkills(Job job, List<JobDtos.JobSkillDto> skillDtos) {
        if (skillDtos == null) return;
        Set<String> seen = new HashSet<>();
        for (JobDtos.JobSkillDto dto : skillDtos) {
            if (dto.name() == null || dto.name().isBlank()) continue;
            String normalized = dto.name().trim().toLowerCase(Locale.ROOT);
            if (!seen.add(normalized)) continue;
            Skill skill = skillService.resolveSingleSkill(dto.name());
            job.getJobSkills().add(JobSkill.builder()
                    .job(job)
                    .skill(skill)
                    .required(dto.required() == null || dto.required())
                    .build());
        }
    }

    private StudentProfile resolveCurrentStudent() {
        Optional<CustomUserDetails> userOpt = SecurityUtils.getCurrentUserOptional();
        if (userOpt.isEmpty() || userOpt.get().getRole() != Role.STUDENT) {
            return null;
        }
        return studentProfileRepository.findDetailedByUserId(userOpt.get().getId()).orElse(null);
    }

    public record BatchJobLookup(
            Map<Long, Long> applicantCounts,
            Map<Long, Long> companyActiveCounts,
            Set<Long> savedJobIds,
            Set<Long> appliedJobIds
    ) {}

    public BatchJobLookup buildLookup(List<Job> jobs, StudentProfile student) {
        if (jobs == null || jobs.isEmpty()) {
            return new BatchJobLookup(Map.of(), Map.of(), Set.of(), Set.of());
        }
        List<Long> jobIds = jobs.stream().map(Job::getId).distinct().toList();
        Map<Long, Long> appCounts = new HashMap<>();
        for (Object[] row : applicationRepository.countApplicantsGroupedByJobIds(jobIds)) {
            appCounts.put((Long) row[0], (Long) row[1]);
        }
        Map<Long, Long> compCounts = new HashMap<>();
        for (Object[] row : jobRepository.countGroupedByCompanyAndStatus(JobStatus.ACTIVE)) {
            compCounts.put((Long) row[0], (Long) row[1]);
        }
        Set<Long> savedIds = student != null
                ? savedJobRepository.findSavedJobIdsByStudentProfileId(student.getId())
                : Set.of();
        Set<Long> appliedIds = student != null
                ? applicationRepository.findAppliedJobIdsByStudentProfileId(student.getId())
                : Set.of();
        return new BatchJobLookup(appCounts, compCounts, savedIds, appliedIds);
    }

    public JobDtos.JobDto enrichJobDtoWithLookup(Job job, StudentProfile student, BatchJobLookup lookup) {
        long applicantsCount = lookup.applicantCounts().getOrDefault(job.getId(), 0L);
        long companyActiveJobs = lookup.companyActiveCounts().getOrDefault(job.getCompany().getId(), 0L);
        JobMatchService.EligibilityResult eligibility = jobMatchService.computeEligibility(job, student);

        if (student == null) {
            return mapper.toJobDto(
                    job, applicantsCount, companyActiveJobs, null, List.of(), List.of(),
                    eligibility.eligible(), eligibility.reason(), false, false);
        }

        JobMatchService.MatchBreakdown match = jobMatchService.computeMatch(student, job);
        boolean saved = lookup.savedJobIds().contains(job.getId());
        boolean applied = lookup.appliedJobIds().contains(job.getId());

        return mapper.toJobDto(
                job,
                applicantsCount,
                companyActiveJobs,
                match.matchPercentage(),
                match.matchedSkills(),
                match.missingSkills(),
                eligibility.eligible(),
                eligibility.reason(),
                saved,
                applied
        );
    }

    public JobDtos.JobDto enrichJobDto(Job job, StudentProfile student) {
        long applicantsCount = applicationRepository.countByJobId(job.getId());
        long companyActiveJobs = jobRepository.countByCompanyIdAndStatus(job.getCompany().getId(), JobStatus.ACTIVE);
        JobMatchService.EligibilityResult eligibility = jobMatchService.computeEligibility(job, student);

        if (student == null) {
            return mapper.toJobDto(
                    job, applicantsCount, companyActiveJobs, null, List.of(), List.of(),
                    eligibility.eligible(), eligibility.reason(), false, false);
        }

        JobMatchService.MatchBreakdown match = jobMatchService.computeMatch(student, job);
        boolean saved = savedJobRepository.existsByStudentProfileIdAndJobId(student.getId(), job.getId());
        boolean applied = applicationRepository.existsByJobIdAndStudentProfileId(job.getId(), student.getId());

        return mapper.toJobDto(
                job,
                applicantsCount,
                companyActiveJobs,
                match.matchPercentage(),
                match.matchedSkills(),
                match.missingSkills(),
                eligibility.eligible(),
                eligibility.reason(),
                saved,
                applied
        );
    }
}
