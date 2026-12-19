package com.smarthire.controller;

import com.smarthire.dto.AdminDtos;
import com.smarthire.dto.FeatureDtos;
import com.smarthire.dto.NotificationDtos;
import com.smarthire.dto.PageResponse;
import com.smarthire.security.SecurityUtils;
import com.smarthire.service.AdminService;
import com.smarthire.service.ApplicationMessageService;
import com.smarthire.service.NotificationService;
import com.smarthire.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class SharedController {

    private final NotificationService notificationService;
    private final StudentService studentService;
    private final AdminService adminService;
    private final ApplicationMessageService applicationMessageService;

    @GetMapping("/api/notifications")
    public ResponseEntity<PageResponse<NotificationDtos.NotificationDto>> getMyNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        return ResponseEntity.ok(notificationService.getMyNotifications(SecurityUtils.requireCurrentUserId(), page, size));
    }

    @GetMapping("/api/notifications/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount() {
        return ResponseEntity.ok(Map.of("unreadCount", notificationService.getUnreadCount(SecurityUtils.requireCurrentUserId())));
    }

    @PatchMapping("/api/notifications/{id}/read")
    public ResponseEntity<NotificationDtos.NotificationDto> markAsRead(@PathVariable Long id) {
        return ResponseEntity.ok(notificationService.markAsRead(id, SecurityUtils.requireCurrentUserId()));
    }

    @PatchMapping("/api/notifications/read-all")
    public ResponseEntity<Map<String, Integer>> markAllAsRead() {
        int updated = notificationService.markAllAsRead(SecurityUtils.requireCurrentUserId());
        return ResponseEntity.ok(Map.of("markedRead", updated));
    }

    @GetMapping("/api/resumes/{id}/download")
    public ResponseEntity<Resource> downloadResume(@PathVariable Long id) {
        var current = SecurityUtils.requireCurrentUser();
        StudentService.ResumeDownload download = studentService.loadResumeFile(id, current.getId(), current.getRole());

        MediaType mediaType = "PDF".equalsIgnoreCase(download.fileType())
                ? MediaType.APPLICATION_PDF
                : MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.wordprocessingml.document");

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + download.fileName() + "\"")
                .body(download.resource());
    }

    @PostMapping("/api/reports")
    public ResponseEntity<AdminDtos.ReportedContentDto> submitReport(
            @Valid @RequestBody AdminDtos.ReportContentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createReport(SecurityUtils.requireCurrentUserId(), request));
    }

    @GetMapping("/api/applications/{applicationId}/messages")
    public ResponseEntity<List<FeatureDtos.ApplicationMessageDto>> getApplicationMessages(
            @PathVariable Long applicationId
    ) {
        var current = SecurityUtils.requireCurrentUser();
        return ResponseEntity.ok(applicationMessageService.getMessages(applicationId, current.getId(), current.getRole()));
    }

    @PostMapping("/api/applications/{applicationId}/messages")
    public ResponseEntity<FeatureDtos.ApplicationMessageDto> sendApplicationMessage(
            @PathVariable Long applicationId,
            @Valid @RequestBody FeatureDtos.SendMessageRequest request
    ) {
        var current = SecurityUtils.requireCurrentUser();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(applicationMessageService.sendMessage(applicationId, current.getId(), current.getRole(), request));
    }
}
