package com.smarthire.service;

import com.smarthire.dto.NotificationDtos;
import com.smarthire.dto.PageResponse;
import com.smarthire.entity.Notification;
import com.smarthire.entity.User;
import com.smarthire.entity.enums.NotificationType;
import com.smarthire.exception.ForbiddenException;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.mapper.SmartHireMapper;
import com.smarthire.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final SmartHireMapper mapper;

    @Transactional
    public void createNotification(User recipient, String title, String message, NotificationType type, Long referenceId) {
        if (recipient == null) return;
        notificationRepository.save(Notification.builder()
                .user(recipient)
                .title(title)
                .message(message)
                .type(type)
                .referenceId(referenceId)
                .isRead(false)
                .build());
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationDtos.NotificationDto> getMyNotifications(Long userId, int page, int size) {
        Page<Notification> result = notificationRepository.findByUserIdOrderByCreatedAtDesc(
                userId, PageRequest.of(page, size));
        return mapper.toPageResponse(result, mapper::toNotificationDto);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public NotificationDtos.NotificationDto markAsRead(Long notificationId, Long userId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getUser().getId().equals(userId)) {
            throw new ForbiddenException("Access denied");
        }
        n.setIsRead(true);
        return mapper.toNotificationDto(notificationRepository.save(n));
    }

    @Transactional
    public int markAllAsRead(Long userId) {
        return notificationRepository.markAllAsRead(userId);
    }
}
