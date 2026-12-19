package com.smarthire.mapper;

import com.smarthire.dto.*;
import com.smarthire.entity.*;
import com.smarthire.entity.enums.JobStatus;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.function.Function;

@Component
public class SmartHireMapper {

    public AuthDtos.UserSummaryDto toUserSummary(User user) {
        return new AuthDtos.UserSummaryDto(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getPhone(),
                user.getRole(),
                user.getActive(),
                user.getCreatedAt()
        );
    }

    public AdminDtos.AdminUserDto toAdminUser(User user) {
        return new AdminDtos.AdminUserDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getActive(),
                user.getCreatedAt()
        );
    }

    public CompanyDtos.CompanyDto toCompanyDto(Company company, long activeJobsCount) {
        if (company == null) return null;
        return new CompanyDtos.CompanyDto(
                company.getId(),
                company.getName(),
                company.getSlug(),
                company.getIndustry(),
                company.getCompanySize(),
                company.getWebsite(),
                company.getHrEmail(),
                company.getHeadquarters(),
                company.getDescription(),
                company.getLogoUrl(),
                company.getFoundedYear(),
                company.getVerified(),
                activeJobsCount,
                company.getCreatedAt()
        );
    }

    public StudentDtos.ResumeDto toResumeDto(Resume resume) {
        List<String> parsedSkills = (resume.getParsedSkills() == null || resume.getParsedSkills().isBlank())
                ? List.of()
                : Arrays.stream(resume.getParsedSkills().split(","))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .toList();
        return new StudentDtos.ResumeDto(
                resume.getId(),
                resume.getFileName(),
                resume.getFileType(),
                resume.getFileSize(),
                parsedSkills,
                resume.getParsedEducation(),
                resume.getParsedSummary(),
                resume.getIsDefault(),
                resume.getUploadedAt()
        );
    }

    public StudentDtos.StudentProfileDto toStudentProfileDto(StudentProfile profile, List<Resume> resumes) {
        List<String> skills = profile.getSkills().stream()
                .map(Skill::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();

        List<StudentDtos.EducationDto> educations = profile.getEducations().stream()
                .map(e -> new StudentDtos.EducationDto(
                        e.getId(), e.getInstitution(), e.getDegree(),
                        e.getFieldOfStudy(), e.getStartYear(), e.getEndYear(), e.getGrade()))
                .toList();

        List<StudentDtos.ExperienceDto> experiences = profile.getExperiences().stream()
                .map(ex -> new StudentDtos.ExperienceDto(
                        ex.getId(), ex.getTitle(), ex.getCompanyName(),
                        ex.getLocation(), ex.getStartDate(), ex.getEndDate(),
                        ex.getCurrentlyWorking(), ex.getDescription()))
                .toList();

        List<StudentDtos.ResumeDto> resumeDtos = resumes.stream()
                .map(this::toResumeDto)
                .toList();

        User user = profile.getUser();
        return new StudentDtos.StudentProfileDto(
                profile.getId(),
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                profile.getHeadline(),
                profile.getBio(),
                profile.getUniversity(),
                profile.getDegree(),
                profile.getFieldOfStudy(),
                profile.getGraduationYear(),
                profile.getCgpa(),
                profile.getLocation(),
                profile.getExperienceYears(),
                profile.getPortfolioUrl(),
                profile.getLinkedinUrl(),
                profile.getGithubUrl(),
                profile.getOpenToWork(),
                profile.getProfileCompletion(),
                skills,
                educations,
                experiences,
                resumeDtos
        );
    }

    public RecruiterDtos.RecruiterProfileDto toRecruiterProfileDto(RecruiterProfile rp, long companyActiveJobs) {
        User user = rp.getUser();
        return new RecruiterDtos.RecruiterProfileDto(
                rp.getId(),
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                rp.getDesignation(),
                rp.getDepartment(),
                rp.getBio(),
                rp.getLinkedinUrl(),
                rp.getVerified(),
                toCompanyDto(rp.getCompany(), companyActiveJobs)
        );
    }

    public JobDtos.JobDto toJobDto(
            Job job,
            long applicantsCount,
            long companyActiveJobs,
            Integer matchPercentage,
            List<String> matchedSkills,
            List<String> missingSkills,
            Boolean eligible,
            String eligibilityReason,
            boolean saved,
            boolean applied
    ) {
        List<JobDtos.JobSkillDto> skillDtos = job.getJobSkills().stream()
                .map(js -> new JobDtos.JobSkillDto(js.getSkill().getName(), js.getRequired()))
                .toList();

        return new JobDtos.JobDto(
                job.getId(),
                job.getTitle(),
                job.getDescription(),
                job.getResponsibilities(),
                job.getRequirements(),
                job.getLocation(),
                job.getWorkMode(),
                job.getEmploymentType(),
                job.getExperienceLevel(),
                job.getMinExperienceYears(),
                job.getMaxExperienceYears(),
                job.getSalaryMin(),
                job.getSalaryMax(),
                job.getCurrency(),
                job.getOpenings(),
                job.getMinCgpa(),
                job.getEligibleGradYear(),
                job.getDeadline(),
                job.getStatus(),
                job.getViewsCount(),
                applicantsCount,
                job.getExternalApplyUrl(),
                job.getSourceType(),
                toCompanyDto(job.getCompany(), companyActiveJobs),
                job.getRecruiterProfile().getId(),
                job.getRecruiterProfile().getUser().getFullName(),
                skillDtos,
                matchPercentage,
                matchedSkills != null ? matchedSkills : List.of(),
                missingSkills != null ? missingSkills : List.of(),
                eligible,
                eligibilityReason,
                saved,
                applied,
                job.getCreatedAt(),
                job.getUpdatedAt()
        );
    }

    public ApplicationDtos.ApplicationDto toApplicationDto(Application app) {
        StudentProfile sp = app.getStudentProfile();
        User studentUser = sp.getUser();
        List<String> skills = sp.getSkills().stream()
                .map(Skill::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();

        ApplicationDtos.CandidateSummaryDto candidate = new ApplicationDtos.CandidateSummaryDto(
                sp.getId(),
                studentUser.getId(),
                studentUser.getFullName(),
                studentUser.getEmail(),
                studentUser.getPhone(),
                sp.getHeadline(),
                sp.getUniversity(),
                sp.getDegree(),
                sp.getGraduationYear(),
                sp.getCgpa(),
                sp.getLocation(),
                sp.getExperienceYears(),
                sp.getLinkedinUrl(),
                sp.getGithubUrl(),
                sp.getPortfolioUrl(),
                skills
        );

        Job job = app.getJob();
        return new ApplicationDtos.ApplicationDto(
                app.getId(),
                job.getId(),
                job.getTitle(),
                job.getLocation(),
                job.getCompany().getName(),
                job.getCompany().getLogoUrl(),
                job.getEmploymentType().name(),
                job.getWorkMode().name(),
                app.getStatus(),
                app.getMatchScore(),
                app.getCoverLetter(),
                app.getRecruiterNotes(),
                app.getResume() != null ? app.getResume().getId() : null,
                app.getResume() != null ? app.getResume().getFileName() : null,
                candidate,
                app.getAppliedAt(),
                app.getUpdatedAt()
        );
    }

    public InterviewDtos.InterviewDto toInterviewDto(Interview interview) {
        Application app = interview.getApplication();
        Job job = app.getJob();
        User candidateUser = app.getStudentProfile().getUser();
        return new InterviewDtos.InterviewDto(
                interview.getId(),
                app.getId(),
                job.getId(),
                job.getTitle(),
                job.getCompany().getName(),
                candidateUser.getFullName(),
                candidateUser.getEmail(),
                interview.getScheduledDate(),
                interview.getStartTime(),
                interview.getDurationMinutes(),
                interview.getMode(),
                interview.getMeetingLink(),
                interview.getLocationAddress(),
                interview.getInterviewerName(),
                interview.getNotes(),
                interview.getStatus(),
                interview.getCreatedAt()
        );
    }

    public NotificationDtos.NotificationDto toNotificationDto(Notification notification) {
        return new NotificationDtos.NotificationDto(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getType(),
                notification.getReferenceId(),
                notification.getIsRead(),
                notification.getCreatedAt()
        );
    }

    public <E, D> PageResponse<D> toPageResponse(Page<E> page, Function<E, D> mapper) {
        return new PageResponse<>(
                page.getContent().stream().map(mapper).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isLast()
        );
    }
}
