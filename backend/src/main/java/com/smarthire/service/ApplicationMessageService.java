package com.smarthire.service;

import com.smarthire.dto.FeatureDtos;
import com.smarthire.entity.Application;
import com.smarthire.entity.ApplicationMessage;
import com.smarthire.entity.User;
import com.smarthire.entity.enums.NotificationType;
import com.smarthire.entity.enums.Role;
import com.smarthire.exception.ForbiddenException;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.repository.ApplicationMessageRepository;
import com.smarthire.repository.ApplicationRepository;
import com.smarthire.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ApplicationMessageService {

    private final ApplicationMessageRepository messageRepository;
    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional(readOnly = true)
    public List<FeatureDtos.ApplicationMessageDto> getMessages(Long applicationId, Long currentUserId, Role role) {
        Application app = authorizeAndLoad(applicationId, currentUserId, role);
        return messageRepository.findByApplicationIdOrderByCreatedAtAsc(app.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public FeatureDtos.ApplicationMessageDto sendMessage(
            Long applicationId, Long currentUserId, Role role, FeatureDtos.SendMessageRequest req
    ) {
        Application app = authorizeAndLoad(applicationId, currentUserId, role);
        User sender = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        ApplicationMessage saved = messageRepository.save(ApplicationMessage.builder()
                .application(app)
                .sender(sender)
                .content(req.content().trim())
                .build());

        User recipient = role == Role.STUDENT
                ? app.getJob().getRecruiterProfile().getUser()
                : app.getStudentProfile().getUser();

        if (!recipient.getId().equals(sender.getId())) {
            notificationService.createNotification(
                    recipient,
                    "New Message: " + app.getJob().getTitle(),
                    sender.getFullName() + " sent you a message regarding " + app.getJob().getTitle() + ".",
                    NotificationType.APPLICATION_UPDATE,
                    app.getId()
            );
        }

        return toDto(saved);
    }

    private Application authorizeAndLoad(Long applicationId, Long currentUserId, Role role) {
        Application app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));

        boolean isStudentOwner = app.getStudentProfile().getUser().getId().equals(currentUserId);
        boolean isRecruiterOwner = app.getJob().getRecruiterProfile().getUser().getId().equals(currentUserId);

        if (role != Role.ADMIN && !isStudentOwner && !isRecruiterOwner) {
            throw new ForbiddenException("You do not have access to this application conversation");
        }
        return app;
    }

    private FeatureDtos.ApplicationMessageDto toDto(ApplicationMessage m) {
        return new FeatureDtos.ApplicationMessageDto(
                m.getId(),
                m.getApplication().getId(),
                m.getSender().getId(),
                m.getSender().getFullName(),
                m.getSender().getRole(),
                m.getContent(),
                m.getCreatedAt()
        );
    }
}
