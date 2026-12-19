package com.smarthire.service;

import com.smarthire.dto.InterviewDtos;
import com.smarthire.dto.PageResponse;
import com.smarthire.entity.Application;
import com.smarthire.entity.Interview;
import com.smarthire.entity.RecruiterProfile;
import com.smarthire.entity.StudentProfile;
import com.smarthire.entity.enums.ApplicationStatus;
import com.smarthire.entity.enums.InterviewStatus;
import com.smarthire.entity.enums.NotificationType;
import com.smarthire.exception.ForbiddenException;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.mapper.SmartHireMapper;
import com.smarthire.repository.ApplicationRepository;
import com.smarthire.repository.InterviewRepository;
import com.smarthire.repository.RecruiterProfileRepository;
import com.smarthire.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class InterviewService {

    private final InterviewRepository interviewRepository;
    private final ApplicationRepository applicationRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final SmartHireMapper mapper;

    @Transactional
    public InterviewDtos.InterviewDto scheduleInterview(Long recruiterUserId, InterviewDtos.ScheduleInterviewRequest req) {
        Application app = applicationRepository.findById(req.applicationId())
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));

        if (!app.getJob().getRecruiterProfile().getUser().getId().equals(recruiterUserId)) {
            throw new ForbiddenException("You can only schedule interviews for your own job postings");
        }

        Interview interview = interviewRepository.save(Interview.builder()
                .application(app)
                .scheduledDate(req.scheduledDate())
                .startTime(req.startTime())
                .durationMinutes(req.durationMinutes() != null ? req.durationMinutes() : 45)
                .mode(req.mode())
                .meetingLink(req.meetingLink() != null ? req.meetingLink().trim() : null)
                .locationAddress(req.locationAddress() != null ? req.locationAddress().trim() : null)
                .interviewerName(req.interviewerName() != null ? req.interviewerName().trim() : app.getJob().getRecruiterProfile().getUser().getFullName())
                .notes(req.notes() != null ? req.notes().trim() : null)
                .status(InterviewStatus.SCHEDULED)
                .build());

        app.setStatus(ApplicationStatus.INTERVIEW_SCHEDULED);
        applicationRepository.save(app);

        notificationService.createNotification(
                app.getStudentProfile().getUser(),
                "Interview Scheduled: " + app.getJob().getTitle(),
                "You have an interview with " + app.getJob().getCompany().getName()
                        + " on " + req.scheduledDate() + " at " + req.startTime() + ".",
                NotificationType.INTERVIEW_SCHEDULED,
                interview.getId()
        );

        emailService.sendInterviewInvite(new EmailService.InterviewEmailPayload(
                app.getStudentProfile().getUser().getEmail(),
                app.getStudentProfile().getUser().getFullName(),
                app.getJob().getCompany().getName(),
                app.getJob().getTitle(),
                interview.getScheduledDate().toString(),
                interview.getStartTime().toString(),
                interview.getDurationMinutes(),
                interview.getMode().name(),
                interview.getMeetingLink(),
                interview.getLocationAddress(),
                interview.getInterviewerName(),
                interview.getNotes()
        ));

        return mapper.toInterviewDto(interview);
    }

    @Transactional
    public InterviewDtos.InterviewDto updateInterview(Long recruiterUserId, Long interviewId, InterviewDtos.UpdateInterviewRequest req) {
        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Interview not found"));

        if (!interview.getApplication().getJob().getRecruiterProfile().getUser().getId().equals(recruiterUserId)) {
            throw new ForbiddenException("Access denied");
        }

        if (req.scheduledDate() != null) interview.setScheduledDate(req.scheduledDate());
        if (req.startTime() != null) interview.setStartTime(req.startTime());
        if (req.durationMinutes() != null) interview.setDurationMinutes(req.durationMinutes());
        if (req.mode() != null) interview.setMode(req.mode());
        if (req.meetingLink() != null) interview.setMeetingLink(req.meetingLink().trim());
        if (req.locationAddress() != null) interview.setLocationAddress(req.locationAddress().trim());
        if (req.interviewerName() != null) interview.setInterviewerName(req.interviewerName().trim());
        if (req.notes() != null) interview.setNotes(req.notes().trim());
        if (req.status() != null) interview.setStatus(req.status());

        Interview saved = interviewRepository.save(interview);

        notificationService.createNotification(
                interview.getApplication().getStudentProfile().getUser(),
                "Interview Updated: " + interview.getApplication().getJob().getTitle(),
                "Your interview status/schedule has been updated (" + saved.getStatus().name() + " on " + saved.getScheduledDate() + " at " + saved.getStartTime() + ").",
                NotificationType.INTERVIEW_SCHEDULED,
                saved.getId()
        );

        return mapper.toInterviewDto(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<InterviewDtos.InterviewDto> getStudentInterviews(Long studentUserId, int page, int size) {
        StudentProfile student = studentProfileRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        Page<Interview> interviews = interviewRepository
                .findByApplicationStudentProfileIdOrderByScheduledDateAscStartTimeAsc(
                        student.getId(), PageRequest.of(page, size));
        return mapper.toPageResponse(interviews, mapper::toInterviewDto);
    }

    @Transactional(readOnly = true)
    public PageResponse<InterviewDtos.InterviewDto> getRecruiterInterviews(Long recruiterUserId, int page, int size) {
        RecruiterProfile recruiter = recruiterProfileRepository.findByUserId(recruiterUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Recruiter profile not found"));
        Page<Interview> interviews = interviewRepository
                .findByApplicationJobRecruiterProfileIdOrderByScheduledDateAscStartTimeAsc(
                        recruiter.getId(), PageRequest.of(page, size));
        return mapper.toPageResponse(interviews, mapper::toInterviewDto);
    }
}
