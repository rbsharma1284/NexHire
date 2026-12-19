package com.smarthire.dto;

import com.smarthire.entity.enums.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public class FeatureDtos {

    public record AtsAnalyzeRequest(
            @NotNull(message = "Job ID is required") Long jobId,
            Long resumeId,
            String customResumeText
    ) {}

    public record AtsAnalysisResponse(
            Long jobId,
            String jobTitle,
            String companyName,
            String resumeName,
            int atsScore,
            int keywordMatchRate,
            int wordCount,
            boolean hasQuantifiedImpact,
            boolean hasActionVerbs,
            List<String> matchedKeywords,
            List<String> missingKeywords,
            List<String> suggestions
    ) {}

    public record PrepQuestionDto(
            String category,
            String topic,
            String question,
            String hint
    ) {}

    public record InterviewPrepResponse(
            Long jobId,
            String jobTitle,
            String companyName,
            List<String> focusTopics,
            List<PrepQuestionDto> questions,
            List<String> checklist
    ) {}

    public record SendMessageRequest(
            @NotBlank(message = "Message content cannot be empty")
            @Size(max = 2000)
            String content
    ) {}

    public record ApplicationMessageDto(
            Long id,
            Long applicationId,
            Long senderUserId,
            String senderName,
            Role senderRole,
            String content,
            LocalDateTime createdAt
    ) {}
}
