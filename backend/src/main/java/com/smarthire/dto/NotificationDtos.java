package com.smarthire.dto;

import com.smarthire.entity.enums.NotificationType;

import java.time.LocalDateTime;

public class NotificationDtos {

    public record NotificationDto(
            Long id,
            String title,
            String message,
            NotificationType type,
            Long referenceId,
            Boolean isRead,
            LocalDateTime createdAt
    ) {}
}
