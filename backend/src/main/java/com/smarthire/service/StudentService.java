package com.smarthire.service;

import com.smarthire.dto.ApplicationDtos;
import com.smarthire.dto.InterviewDtos;
import com.smarthire.dto.JobDtos;
import com.smarthire.dto.StudentDtos;
import com.smarthire.entity.*;
import com.smarthire.entity.enums.ApplicationStatus;
import com.smarthire.entity.enums.InterviewStatus;
import com.smarthire.entity.enums.JobStatus;
import com.smarthire.entity.enums.Role;
import com.smarthire.exception.BadRequestException;
import com.smarthire.exception.ForbiddenException;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.mapper.SmartHireMapper;
import com.smarthire.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class StudentService {

    private final StudentProfileRepository studentProfileRepository;
    private final UserRepository userRepository;
    private final ResumeRepository resumeRepository;
    private final ApplicationRepository applicationRepository;
    private final InterviewRepository interviewRepository;
    private final SavedJobRepository savedJobRepository;
    private final RecentlyViewedJobRepository recentlyViewedJobRepository;
    private final JobRepository jobRepository;
    private final SkillService skillService;
    private final ResumeParserService resumeParserService;
    private final JobMatchService jobMatchService;
    private final NotificationService notificationService;
    private final SmartHireMapper mapper;

    @Value("${app.storage.upload-dir:./uploads/resumes}")
    private String uploadDir;

    @Transactional(readOnly = true)
    public StudentProfile getProfileEntity(Long userId) {
        return studentProfileRepository.findDetailedByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
    }

    @Transactional(readOnly = true)
    public StudentDtos.StudentProfileDto getProfile(Long userId) {
        StudentProfile profile = getProfileEntity(userId);
        List<Resume> resumes = resumeRepository.findByStudentProfileIdOrderByUploadedAtDesc(profile.getId());
        return mapper.toStudentProfileDto(profile, resumes);
    }

    @Transactional
    public StudentDtos.StudentProfileDto updateProfile(Long userId, StudentDtos.UpdateStudentProfileRequest req) {
        StudentProfile profile = getProfileEntity(userId);
        User user = profile.getUser();

        if (req.fullName() != null && !req.fullName().isBlank()) {
            user.setFullName(req.fullName().trim());
        }
        if (req.phone() != null) {
            user.setPhone(req.phone().trim());
        }
        userRepository.save(user);

        if (req.headline() != null) profile.setHeadline(req.headline().trim());
        if (req.bio() != null) profile.setBio(req.bio().trim());
        if (req.university() != null) profile.setUniversity(req.university().trim());
        if (req.degree() != null) profile.setDegree(req.degree().trim());
        if (req.fieldOfStudy() != null) profile.setFieldOfStudy(req.fieldOfStudy().trim());
        if (req.graduationYear() != null) profile.setGraduationYear(req.graduationYear());
        if (req.cgpa() != null) profile.setCgpa(req.cgpa());
        if (req.location() != null) profile.setLocation(req.location().trim());
        if (req.experienceYears() != null) profile.setExperienceYears(req.experienceYears());
        if (req.portfolioUrl() != null) profile.setPortfolioUrl(req.portfolioUrl().trim());
        if (req.linkedinUrl() != null) profile.setLinkedinUrl(req.linkedinUrl().trim());
        if (req.githubUrl() != null) profile.setGithubUrl(req.githubUrl().trim());
        if (req.openToWork() != null) profile.setOpenToWork(req.openToWork());

        if (req.skills() != null) {
            profile.setSkills(skillService.resolveSkills(req.skills()));
        }

        if (req.educations() != null) {
            profile.getEducations().clear();
            for (StudentDtos.EducationDto ed : req.educations()) {
                profile.getEducations().add(StudentEducation.builder()
                        .studentProfile(profile)
                        .institution(ed.institution().trim())
                        .degree(ed.degree().trim())
                        .fieldOfStudy(ed.fieldOfStudy())
                        .startYear(ed.startYear())
                        .endYear(ed.endYear())
                        .grade(ed.grade())
                        .build());
            }
        }

        if (req.experiences() != null) {
            profile.getExperiences().clear();
            for (StudentDtos.ExperienceDto ex : req.experiences()) {
                profile.getExperiences().add(StudentExperience.builder()
                        .studentProfile(profile)
                        .title(ex.title().trim())
                        .companyName(ex.companyName().trim())
                        .location(ex.location())
                        .startDate(ex.startDate())
                        .endDate(ex.endDate())
                        .currentlyWorking(Boolean.TRUE.equals(ex.currentlyWorking()))
                        .description(ex.description())
                        .build());
            }
        }

        long resumeCount = resumeRepository.countByStudentProfileId(profile.getId());
        profile.setProfileCompletion(calculateCompletion(profile, resumeCount));
        StudentProfile saved = studentProfileRepository.save(profile);
        List<Resume> resumes = resumeRepository.findByStudentProfileIdOrderByUploadedAtDesc(saved.getId());
        return mapper.toStudentProfileDto(saved, resumes);
    }

    @Transactional
    public StudentDtos.ResumeDto uploadResume(Long userId, MultipartFile file) {
        StudentProfile profile = getProfileEntity(userId);
        ResumeParserService.ParsedResumeData parsed = resumeParserService.parse(file);

        try {
            Path root = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(root);

            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "resume." + parsed.fileType().toLowerCase();
            String safeName = originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            String storedFileName = "student_" + profile.getId() + "_" + UUID.randomUUID().toString().substring(0, 8) + "_" + safeName;
            Path target = root.resolve(storedFileName);
            Files.write(target, file.getBytes());

            boolean isFirst = resumeRepository.countByStudentProfileId(profile.getId()) == 0;

            Resume resume = resumeRepository.save(Resume.builder()
                    .studentProfile(profile)
                    .fileName(originalName)
                    .fileType(parsed.fileType())
                    .fileSize(file.getSize())
                    .storagePath(target.toString())
                    .rawText(parsed.rawText())
                    .parsedSkills(String.join(", ", parsed.extractedSkills()))
                    .parsedEducation(parsed.extractedEducation())
                    .parsedSummary(parsed.extractedSummary())
                    .isDefault(isFirst)
                    .build());

            long resumeCount = resumeRepository.countByStudentProfileId(profile.getId());
            profile.setProfileCompletion(calculateCompletion(profile, resumeCount));
            studentProfileRepository.save(profile);

            return mapper.toResumeDto(resume);
        } catch (IOException ex) {
            throw new BadRequestException("Failed to store resume file: " + ex.getMessage());
        }
    }

    @Transactional
    public StudentDtos.StudentProfileDto confirmParsedSkills(Long userId, Long resumeId, List<String> confirmedSkills) {
        StudentProfile profile = getProfileEntity(userId);
        resumeRepository.findByIdAndStudentProfileId(resumeId, profile.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found"));

        Set<Skill> newSkills = skillService.resolveSkills(confirmedSkills);
        profile.getSkills().addAll(newSkills);

        long resumeCount = resumeRepository.countByStudentProfileId(profile.getId());
        profile.setProfileCompletion(calculateCompletion(profile, resumeCount));
        StudentProfile saved = studentProfileRepository.save(profile);
        return mapper.toStudentProfileDto(saved, resumeRepository.findByStudentProfileIdOrderByUploadedAtDesc(saved.getId()));
    }

    @Transactional
    public StudentDtos.ResumeDto setDefaultResume(Long userId, Long resumeId) {
        StudentProfile profile = getProfileEntity(userId);
        List<Resume> all = resumeRepository.findByStudentProfileIdOrderByUploadedAtDesc(profile.getId());
        Resume target = null;
        for (Resume r : all) {
            boolean match = r.getId().equals(resumeId);
            r.setIsDefault(match);
            if (match) target = r;
        }
        if (target == null) {
            throw new ResourceNotFoundException("Resume not found");
        }
        resumeRepository.saveAll(all);
        return mapper.toResumeDto(target);
    }

    @Transactional
    public void deleteResume(Long userId, Long resumeId) {
        StudentProfile profile = getProfileEntity(userId);
        Resume resume = resumeRepository.findByIdAndStudentProfileId(resumeId, profile.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found"));
        try {
            Files.deleteIfExists(Paths.get(resume.getStoragePath()));
        } catch (IOException ignored) {}
        resumeRepository.delete(resume);
        long resumeCount = resumeRepository.countByStudentProfileId(profile.getId());
        profile.setProfileCompletion(calculateCompletion(profile, resumeCount));
        studentProfileRepository.save(profile);
    }

    @Transactional(readOnly = true)
    public ResumeDownload loadResumeFile(Long resumeId, Long requesterUserId, Role role) {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found"));

        if (role == Role.STUDENT && !resume.getStudentProfile().getUser().getId().equals(requesterUserId)) {
            throw new ForbiddenException("You can only download your own resumes");
        }
        if (role == Role.RECRUITER) {
            boolean hasAppliedToRecruiter = applicationRepository
                    .findTop5ByStudentProfileIdOrderByAppliedAtDesc(resume.getStudentProfile().getId())
                    .stream()
                    .anyMatch(a -> a.getJob().getRecruiterProfile().getUser().getId().equals(requesterUserId));
            // Fallback check across all student applications
            if (!hasAppliedToRecruiter) {
                hasAppliedToRecruiter = applicationRepository
                        .findByStudentProfileIdOrderByAppliedAtDesc(resume.getStudentProfile().getId(), PageRequest.of(0, 100))
                        .getContent()
                        .stream()
                        .anyMatch(a -> a.getJob().getRecruiterProfile().getUser().getId().equals(requesterUserId));
            }
            if (!hasAppliedToRecruiter) {
                throw new ForbiddenException("You can only view resumes of candidates who applied to your jobs");
            }
        }
        try {
            Path path = Paths.get(resume.getStoragePath());
            Resource resource = new UrlResource(path.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("Resume file not found on server");
            }
            return new ResumeDownload(resume.getFileName(), resume.getFileType(), resource);
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Invalid resume path");
        }
    }

    @Transactional(readOnly = true)
    public StudentDtos.StudentDashboardDto getDashboard(Long userId) {
        StudentProfile profile = getProfileEntity(userId);
        List<Resume> resumes = resumeRepository.findByStudentProfileIdOrderByUploadedAtDesc(profile.getId());
        StudentDtos.StudentProfileDto profileDto = mapper.toStudentProfileDto(profile, resumes);

        long totalApplications = applicationRepository.countByStudentProfileId(profile.getId());
        long shortlistedCount = applicationRepository.countByStudentProfileIdAndStatus(profile.getId(), ApplicationStatus.SHORTLISTED)
                + applicationRepository.countByStudentProfileIdAndStatus(profile.getId(), ApplicationStatus.SELECTED);
        long savedJobsCount = savedJobRepository.countByStudentProfileId(profile.getId());
        long unreadNotifications = notificationService.getUnreadCount(userId);

        List<ApplicationDtos.ApplicationDto> recentApps = applicationRepository
                .findTop5ByStudentProfileIdOrderByAppliedAtDesc(profile.getId())
                .stream()
                .map(mapper::toApplicationDto)
                .toList();

        List<InterviewDtos.InterviewDto> upcomingInterviews = interviewRepository
                .findTop5ByApplicationStudentProfileIdAndScheduledDateGreaterThanEqualAndStatusInOrderByScheduledDateAscStartTimeAsc(
                        profile.getId(),
                        LocalDate.now(),
                        List.of(InterviewStatus.SCHEDULED, InterviewStatus.RESCHEDULED)
                )
                .stream()
                .map(mapper::toInterviewDto)
                .toList();

        List<Job> activeJobs = jobRepository.findDetailedByStatusOrderByCreatedAtDesc(JobStatus.ACTIVE);
        List<Job> savedEntities = savedJobRepository
                .findByStudentProfileIdOrderBySavedAtDesc(profile.getId(), PageRequest.of(0, 4))
                .getContent()
                .stream()
                .map(SavedJob::getJob)
                .toList();
        List<Job> recentEntities = recentlyViewedJobRepository
                .findTop8ByStudentProfileIdOrderByViewedAtDesc(profile.getId())
                .stream()
                .limit(4)
                .map(RecentlyViewedJob::getJob)
                .toList();

        List<Job> allReferencedJobs = new ArrayList<>();
        allReferencedJobs.addAll(activeJobs);
        allReferencedJobs.addAll(savedEntities);
        allReferencedJobs.addAll(recentEntities);

        List<Long> allJobIds = allReferencedJobs.stream().map(Job::getId).distinct().toList();
        Map<Long, Long> appCounts = new HashMap<>();
        if (!allJobIds.isEmpty()) {
            for (Object[] row : applicationRepository.countApplicantsGroupedByJobIds(allJobIds)) {
                appCounts.put((Long) row[0], (Long) row[1]);
            }
        }
        Map<Long, Long> compCounts = new HashMap<>();
        for (Object[] row : jobRepository.countGroupedByCompanyAndStatus(JobStatus.ACTIVE)) {
            compCounts.put((Long) row[0], (Long) row[1]);
        }
        Set<Long> savedIds = savedJobRepository.findSavedJobIdsByStudentProfileId(profile.getId());
        Set<Long> appliedIds = applicationRepository.findAppliedJobIdsByStudentProfileId(profile.getId());

        List<JobDtos.JobDto> recommendedJobs = activeJobs.stream()
                .map(job -> toStudentJobDtoFast(job, profile, appCounts, compCounts, savedIds, appliedIds))
                .sorted(Comparator.comparing(JobDtos.JobDto::matchPercentage, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(4)
                .toList();

        List<JobDtos.JobDto> savedJobs = savedEntities.stream()
                .map(job -> toStudentJobDtoFast(job, profile, appCounts, compCounts, savedIds, appliedIds))
                .toList();

        List<JobDtos.JobDto> recentlyViewed = recentEntities.stream()
                .map(job -> toStudentJobDtoFast(job, profile, appCounts, compCounts, savedIds, appliedIds))
                .toList();

        return new StudentDtos.StudentDashboardDto(
                profileDto,
                totalApplications,
                shortlistedCount,
                upcomingInterviews.size(),
                savedJobsCount,
                unreadNotifications,
                recentApps,
                upcomingInterviews,
                recommendedJobs,
                savedJobs,
                recentlyViewed
        );
    }

    private JobDtos.JobDto toStudentJobDtoFast(
            Job job,
            StudentProfile profile,
            Map<Long, Long> appCounts,
            Map<Long, Long> compCounts,
            Set<Long> savedIds,
            Set<Long> appliedIds
    ) {
        JobMatchService.MatchBreakdown match = jobMatchService.computeMatch(profile, job);
        JobMatchService.EligibilityResult eligibility = jobMatchService.computeEligibility(job, profile);
        long applicantsCount = appCounts.getOrDefault(job.getId(), 0L);
        long companyActiveJobs = compCounts.getOrDefault(job.getCompany().getId(), 0L);
        boolean saved = savedIds.contains(job.getId());
        boolean applied = appliedIds.contains(job.getId());
        return mapper.toJobDto(job, applicantsCount, companyActiveJobs,
                match.matchPercentage(), match.matchedSkills(), match.missingSkills(),
                eligibility.eligible(), eligibility.reason(), saved, applied);
    }

    private JobDtos.JobDto toStudentJobDto(Job job, StudentProfile profile) {
        JobMatchService.MatchBreakdown match = jobMatchService.computeMatch(profile, job);
        JobMatchService.EligibilityResult eligibility = jobMatchService.computeEligibility(job, profile);
        long applicantsCount = applicationRepository.countByJobId(job.getId());
        long companyActiveJobs = jobRepository.countByCompanyIdAndStatus(job.getCompany().getId(), JobStatus.ACTIVE);
        boolean saved = savedJobRepository.existsByStudentProfileIdAndJobId(profile.getId(), job.getId());
        boolean applied = applicationRepository.existsByJobIdAndStudentProfileId(job.getId(), profile.getId());
        return mapper.toJobDto(job, applicantsCount, companyActiveJobs,
                match.matchPercentage(), match.matchedSkills(), match.missingSkills(),
                eligibility.eligible(), eligibility.reason(), saved, applied);
    }

    private int calculateCompletion(StudentProfile p, long resumeCount) {
        int score = 15; // account registered
        if (p.getHeadline() != null && !p.getHeadline().isBlank()) score += 10;
        if (p.getBio() != null && !p.getBio().isBlank()) score += 10;
        if (p.getUniversity() != null && !p.getUniversity().isBlank()) score += 10;
        if (p.getDegree() != null && !p.getDegree().isBlank()) score += 10;
        if (p.getLocation() != null && !p.getLocation().isBlank()) score += 5;
        if (!p.getSkills().isEmpty()) score += 15;
        if (!p.getEducations().isEmpty()) score += 10;
        if (resumeCount > 0) score += 15;
        return Math.min(100, score);
    }

    public record ResumeDownload(String fileName, String fileType, Resource resource) {}
}
