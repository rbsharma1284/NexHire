package com.smarthire.service;

import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@Service
@Slf4j
public class EmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final boolean mailEnabled;
    private final String fromAddress;
    private final String mailUsername;

    public EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${app.mail.enabled:false}") boolean mailEnabled,
            @Value("${app.mail.from:noreply@nexhire.io}") String fromAddress,
            @Value("${spring.mail.username:}") String mailUsername
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailEnabled = mailEnabled;
        this.fromAddress = fromAddress;
        this.mailUsername = mailUsername;
    }

    public record ApplicationEmailPayload(
            String companyHrEmail,
            String companyName,
            String jobTitle,
            String candidateName,
            String candidateEmail,
            String candidatePhone,
            String candidateHeadline,
            String university,
            String degree,
            int matchScore,
            List<String> skills,
            String coverLetter,
            String resumeFileName,
            String resumeStoragePath
    ) {}

    public record StatusEmailPayload(
            String studentEmail,
            String studentName,
            String companyName,
            String jobTitle,
            String newStatus,
            String recruiterNotes
    ) {}

    public record InterviewEmailPayload(
            String studentEmail,
            String studentName,
            String companyName,
            String jobTitle,
            String scheduledDate,
            String startTime,
            int durationMinutes,
            String mode,
            String meetingLink,
            String locationAddress,
            String interviewerName,
            String notes
    ) {}

    public boolean isSmtpReady() {
        return mailEnabled
                && mailUsername != null
                && !mailUsername.isBlank()
                && mailSenderProvider.getIfAvailable() != null;
    }

    @Async
    public void sendApplicationToCompany(ApplicationEmailPayload payload) {
        if (payload.companyHrEmail() == null || payload.companyHrEmail().isBlank()) {
            return;
        }
        String subject = String.format("[NexHire] New Application: %s for %s (%d%% Match)",
                payload.candidateName(), payload.jobTitle(), payload.matchScore());

        String skillsHtml = payload.skills() == null || payload.skills().isEmpty()
                ? "Not specified"
                : esc(String.join(", ", payload.skills()));

        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:620px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                  <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
                    <h2 style="margin:0;font-size:18px;">NexHire • Candidate Application</h2>
                    <p style="margin:4px 0 0;color:#c7d2fe;font-size:13px;">%s — %s</p>
                  </div>
                  <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
                    <p>Hello <strong>%s</strong> Hiring Team,</p>
                    <p><strong>%s</strong> has applied for <strong>%s</strong> with a <strong>%d%% skill match</strong>.</p>
                    <table style="width:100%%;border-collapse:collapse;background:#f8fafc;border-radius:8px;margin:16px 0;">
                      <tr><td style="padding:8px 12px;font-weight:600;color:#475569;">Candidate Email</td><td style="padding:8px 12px;">%s</td></tr>
                      <tr><td style="padding:8px 12px;font-weight:600;color:#475569;">Phone</td><td style="padding:8px 12px;">%s</td></tr>
                      <tr><td style="padding:8px 12px;font-weight:600;color:#475569;">Headline</td><td style="padding:8px 12px;">%s</td></tr>
                      <tr><td style="padding:8px 12px;font-weight:600;color:#475569;">Education</td><td style="padding:8px 12px;">%s</td></tr>
                      <tr><td style="padding:8px 12px;font-weight:600;color:#475569;">Skills</td><td style="padding:8px 12px;">%s</td></tr>
                    </table>
                    %s
                    <p style="margin-top:16px;font-size:12px;color:#64748b;">Log in to your NexHire Recruiter Dashboard to shortlist, add notes, or schedule an interview.</p>
                  </div>
                </div>
                """.formatted(
                esc(payload.companyName()),
                esc(payload.jobTitle()),
                esc(payload.companyName()),
                esc(payload.candidateName()),
                esc(payload.jobTitle()),
                payload.matchScore(),
                esc(payload.candidateEmail()),
                esc(nonEmpty(payload.candidatePhone(), "Not provided")),
                esc(nonEmpty(payload.candidateHeadline(), "—")),
                esc((nonEmpty(payload.degree(), "") + " " + nonEmpty(payload.university(), "")).trim()),
                skillsHtml,
                payload.coverLetter() != null && !payload.coverLetter().isBlank()
                        ? "<div style=\"background:#eef2ff;padding:14px;border-radius:8px;margin-top:12px;\"><strong>Cover Letter:</strong><br/>"
                        + esc(payload.coverLetter()).replace("\n", "<br/>") + "</div>"
                        : ""
        );

        sendMimeEmail(
                payload.companyHrEmail(),
                subject,
                html,
                payload.resumeFileName(),
                payload.resumeStoragePath()
        );
    }

    @Async
    public void sendApplicationConfirmationToStudent(ApplicationEmailPayload payload) {
        if (payload.candidateEmail() == null || payload.candidateEmail().isBlank()) return;
        String subject = String.format("Application Received: %s at %s", payload.jobTitle(), payload.companyName());
        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                  <div style="background:#4f46e5;color:#ffffff;padding:20px 24px;">
                    <h2 style="margin:0;font-size:18px;">NexHire • Application Confirmed</h2>
                  </div>
                  <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
                    <p>Hi <strong>%s</strong>,</p>
                    <p>Your application for <strong>%s</strong> at <strong>%s</strong> has been submitted successfully (Skill Match: <strong>%d%%</strong>).</p>
                    <p>You can track real-time status updates in your NexHire Student Dashboard.</p>
                  </div>
                </div>
                """.formatted(
                esc(payload.candidateName()),
                esc(payload.jobTitle()),
                esc(payload.companyName()),
                payload.matchScore()
        );
        sendMimeEmail(payload.candidateEmail(), subject, html, null, null);
    }

    @Async
    public void sendStatusUpdateToStudent(StatusEmailPayload payload) {
        if (payload.studentEmail() == null || payload.studentEmail().isBlank()) return;
        String readableStatus = payload.newStatus().replace('_', ' ');
        String subject = String.format("Application Update: %s (%s)", payload.jobTitle(), readableStatus);
        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                  <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
                    <h2 style="margin:0;font-size:18px;">NexHire • Application Status Update</h2>
                  </div>
                  <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
                    <p>Hi <strong>%s</strong>,</p>
                    <p>Your application for <strong>%s</strong> at <strong>%s</strong> has moved to: <strong>%s</strong>.</p>
                    %s
                  </div>
                </div>
                """.formatted(
                esc(payload.studentName()),
                esc(payload.jobTitle()),
                esc(payload.companyName()),
                esc(readableStatus),
                payload.recruiterNotes() != null && !payload.recruiterNotes().isBlank()
                        ? "<p style=\"background:#f8fafc;padding:12px;border-radius:8px;\"><strong>Recruiter Note:</strong> "
                        + esc(payload.recruiterNotes()) + "</p>"
                        : ""
        );
        sendMimeEmail(payload.studentEmail(), subject, html, null, null);
    }

    @Async
    public void sendInterviewInvite(InterviewEmailPayload payload) {
        if (payload.studentEmail() == null || payload.studentEmail().isBlank()) return;
        String subject = String.format("Interview Scheduled: %s at %s (%s)",
                payload.jobTitle(), payload.companyName(), payload.scheduledDate());
        String locationLine = (payload.meetingLink() != null && !payload.meetingLink().isBlank())
                ? "<p><strong>Meeting Link:</strong> <a href=\"" + esc(payload.meetingLink()) + "\">" + esc(payload.meetingLink()) + "</a></p>"
                : "<p><strong>Location:</strong> " + esc(nonEmpty(payload.locationAddress(), "Details in NexHire portal")) + "</p>";

        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                  <div style="background:#4f46e5;color:#ffffff;padding:20px 24px;">
                    <h2 style="margin:0;font-size:18px;">NexHire • Interview Invitation</h2>
                  </div>
                  <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
                    <p>Hi <strong>%s</strong>,</p>
                    <p><strong>%s</strong> has scheduled your interview for <strong>%s</strong>.</p>
                    <div style="background:#f8fafc;padding:14px;border-radius:8px;margin:14px 0;">
                      <p style="margin:4px 0;"><strong>Date &amp; Time:</strong> %s at %s (%d mins)</p>
                      <p style="margin:4px 0;"><strong>Mode:</strong> %s</p>
                      <p style="margin:4px 0;"><strong>Interviewer:</strong> %s</p>
                      %s
                    </div>
                    %s
                  </div>
                </div>
                """.formatted(
                esc(payload.studentName()),
                esc(payload.companyName()),
                esc(payload.jobTitle()),
                esc(payload.scheduledDate()),
                esc(payload.startTime()),
                payload.durationMinutes(),
                esc(payload.mode()),
                esc(nonEmpty(payload.interviewerName(), "Hiring Panel")),
                locationLine,
                payload.notes() != null && !payload.notes().isBlank()
                        ? "<p><strong>Notes:</strong> " + esc(payload.notes()) + "</p>"
                        : ""
        );
        sendMimeEmail(payload.studentEmail(), subject, html, null, null);
    }

    public boolean sendSmtpTestEmail(String recipientEmail) {
        if (!isSmtpReady()) {
            return false;
        }
        String html = """
                <div style="font-family:Inter,Arial,sans-serif;padding:20px;border:1px solid #e2e8f0;border-radius:10px;">
                  <h2 style="color:#4f46e5;margin-top:0;">NexHire SMTP Test Successful</h2>
                  <p>Your NexHire backend is connected to SMTP and ready to deliver candidate applications, resumes, and interview invites.</p>
                </div>
                """;
        return sendMimeEmailInternal(recipientEmail, "[NexHire] SMTP Configuration Verified", html, null, null);
    }

    public boolean sendPasswordResetOtp(String recipientEmail, String fullName, String otpCode, int expiresInMinutes) {
        if (!isSmtpReady() || recipientEmail == null || recipientEmail.isBlank()) {
            return false;
        }
        String subject = "[NexHire] Password Reset Verification Code";
        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                  <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
                    <h2 style="margin:0;font-size:18px;">NexHire &bull; Password Reset</h2>
                  </div>
                  <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
                    <p>Hi <strong>%s</strong>,</p>
                    <p>We received a request to reset your NexHire password. Enter the 6-digit verification code below:</p>
                    <div style="margin:20px 0;padding:16px;text-align:center;background:#eef2ff;border:1px dashed #6366f1;border-radius:10px;">
                      <span style="font-size:28px;font-weight:800;letter-spacing:6px;color:#312e81;">%s</span>
                    </div>
                    <p style="font-size:13px;color:#475569;">This code expires in <strong>%d minutes</strong>. If you did not request a password reset, you can safely ignore this email.</p>
                  </div>
                </div>
                """.formatted(esc(nonEmpty(fullName, "User")), esc(otpCode), expiresInMinutes);
        return sendMimeEmailInternal(recipientEmail, subject, html, null, null);
    }

    private void sendMimeEmail(String to, String subject, String html, String attachmentName, String attachmentPath) {
        if (!isSmtpReady()) {
            log.info("[SMTP disabled or unconfigured] Skipped sending email '{}' to {}", subject, to);
            return;
        }
        sendMimeEmailInternal(to, subject, html, attachmentName, attachmentPath);
    }

    private boolean sendMimeEmailInternal(
            String to, String subject, String html, String attachmentName, String attachmentPath
    ) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null) return false;

        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            String effectiveFrom = (fromAddress != null && !fromAddress.isBlank()) ? fromAddress : mailUsername;
            helper.setFrom(effectiveFrom);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);

            if (attachmentPath != null && !attachmentPath.isBlank()) {
                Path path = Path.of(attachmentPath);
                if (Files.exists(path) && Files.isRegularFile(path)) {
                    File file = path.toFile();
                    String name = (attachmentName != null && !attachmentName.isBlank()) ? attachmentName : file.getName();
                    helper.addAttachment(name, new FileSystemResource(file));
                }
            }
            sender.send(message);
            log.info("SMTP email sent to {} | Subject: {}", to, subject);
            return true;
        } catch (Exception ex) {
            log.error("Failed to send SMTP email to {}: {}", to, ex.getMessage());
            return false;
        }
    }

    private String esc(String val) {
        return val == null ? "" : HtmlUtils.htmlEscape(val);
    }

    private String nonEmpty(String val, String fallback) {
        return (val == null || val.isBlank()) ? fallback : val;
    }
}
