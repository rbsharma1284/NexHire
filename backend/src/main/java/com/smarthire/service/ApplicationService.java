package com.smarthire.service;

import com.smarthire.dto.ApplicationDtos;
import com.smarthire.dto.PageResponse;
import com.smarthire.entity.*;
import com.smarthire.entity.enums.ApplicationStatus;
import com.smarthire.entity.enums.JobStatus;
import com.smarthire.entity.enums.NotificationType;
import com.smarthire.entity.enums.Role;
import com.smarthire.exception.BadRequestException;
import com.smarthire.exception.DuplicateResourceException;
import com.smarthire.exception.ForbiddenException;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.mapper.SmartHireMapper;
import com.smarthire.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final JobRepository jobRepository;
    private final ResumeRepository resumeRepository;
    private final JobMatchService jobMatchService;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final SmartHireMapper mapper;

    @Transactional
    public ApplicationDtos.ApplicationDto applyForJob(Long studentUserId, ApplicationDtos.ApplyJobRequest req) {
        StudentProfile student = studentProfileRepository.findDetailedByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        Job job = jobRepository.findDetailedById(req.jobId())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));

        if (job.getStatus() != JobStatus.ACTIVE) {
            throw new BadRequestException("This job is no longer accepting applications.");
        }

        if (applicationRepository.existsByJobIdAndStudentProfileId(job.getId(), student.getId())) {
            throw new DuplicateResourceException("You have already applied to this job.");
        }

        Resume resume = null;
        if (req.resumeId() != null) {
            resume = resumeRepository.findByIdAndStudentProfileId(req.resumeId(), student.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Selected resume not found"));
        } else {
            resume = resumeRepository.findFirstByStudentProfileIdAndIsDefaultTrue(student.getId()).orElse(null);
        }

        int matchScore = jobMatchService.computeMatch(student, job).matchPercentage();

        Application app = applicationRepository.save(Application.builder()
                .job(job)
                .studentProfile(student)
                .resume(resume)
                .coverLetter(req.coverLetter() != null ? req.coverLetter().trim() : null)
                .status(ApplicationStatus.APPLIED)
                .matchScore(matchScore)
                .build());

        boolean isExternalTracked = job.getExternalApplyUrl() != null && !job.getExternalApplyUrl().isBlank();
        if (!isExternalTracked) {
            notificationService.createNotification(
                    job.getRecruiterProfile().getUser(),
                    "New Candidate Application",
                    student.getUser().getFullName() + " applied for " + job.getTitle() + " (" + matchScore + "% skill match).",
                    NotificationType.APPLICATION_UPDATE,
                    app.getId()
            );
        }

        String targetHrEmail = (job.getCompany().getHrEmail() != null && !job.getCompany().getHrEmail().isBlank())
                ? job.getCompany().getHrEmail()
                : job.getRecruiterProfile().getUser().getEmail();
        List<String> skillNames = student.getSkills().stream().map(Skill::getName).sorted().toList();
        EmailService.ApplicationEmailPayload emailPayload = new EmailService.ApplicationEmailPayload(
                targetHrEmail,
                job.getCompany().getName(),
                job.getTitle(),
                student.getUser().getFullName(),
                student.getUser().getEmail(),
                student.getUser().getPhone(),
                student.getHeadline(),
                student.getUniversity(),
                student.getDegree(),
                matchScore,
                skillNames,
                app.getCoverLetter(),
                resume != null ? resume.getFileName() : null,
                resume != null ? resume.getStoragePath() : null
        );
        if (!isExternalTracked) {
            emailService.sendApplicationToCompany(emailPayload);
        }
        emailService.sendApplicationConfirmationToStudent(emailPayload);

        return mapper.toApplicationDto(app);
    }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationDtos.ApplicationDto> getStudentApplications(Long studentUserId, int page, int size) {
        StudentProfile student = studentProfileRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        Page<Application> apps = applicationRepository.findByStudentProfileIdOrderByAppliedAtDesc(
                student.getId(), PageRequest.of(page, size));
        return mapper.toPageResponse(apps, mapper::toApplicationDto);
    }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationDtos.ApplicationDto> getRecruiterApplicants(
            Long recruiterUserId, Long jobId, ApplicationStatus status, String search, int page, int size
    ) {
        RecruiterProfile recruiter = recruiterProfileRepository.findByUserId(recruiterUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));
        String cleanSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        Page<Application> apps = applicationRepository.searchRecruiterApplicants(
                recruiter.getId(), jobId, status, cleanSearch, PageRequest.of(page, size));
        return mapper.toPageResponse(apps, mapper::toApplicationDto);
    }

    @Transactional(readOnly = true)
    public ApplicationDtos.ApplicationDto getApplicationDetails(Long userId, Role role, Long applicationId) {
        Application app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));

        if (role == Role.STUDENT && !app.getStudentProfile().getUser().getId().equals(userId)) {
            throw new ForbiddenException("Access denied");
        }
        if (role == Role.RECRUITER && !app.getJob().getRecruiterProfile().getUser().getId().equals(userId)) {
            throw new ForbiddenException("Access denied");
        }
        return mapper.toApplicationDto(app);
    }

    @Transactional
    public ApplicationDtos.ApplicationDto updateStatus(
            Long recruiterUserId, Long applicationId, ApplicationDtos.UpdateApplicationStatusRequest req
    ) {
        Application app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));

        if (!app.getJob().getRecruiterProfile().getUser().getId().equals(recruiterUserId)) {
            throw new ForbiddenException("You can only update applications for your own job postings");
        }

        app.setStatus(req.status());
        if (req.recruiterNotes() != null) {
            app.setRecruiterNotes(req.recruiterNotes().trim());
        }
        Application saved = applicationRepository.save(app);

        notificationService.createNotification(
                app.getStudentProfile().getUser(),
                "Application Status Updated",
                "Your application for " + app.getJob().getTitle() + " at " + app.getJob().getCompany().getName()
                        + " is now " + req.status().name().replace('_', ' ') + ".",
                NotificationType.APPLICATION_UPDATE,
                saved.getId()
        );

        emailService.sendStatusUpdateToStudent(new EmailService.StatusEmailPayload(
                saved.getStudentProfile().getUser().getEmail(),
                saved.getStudentProfile().getUser().getFullName(),
                saved.getJob().getCompany().getName(),
                saved.getJob().getTitle(),
                saved.getStatus().name(),
                saved.getRecruiterNotes()
        ));

        return mapper.toApplicationDto(saved);
    }
}
