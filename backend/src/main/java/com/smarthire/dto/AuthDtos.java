package com.smarthire.dto;

import com.smarthire.entity.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
            String password,

            String phone,

            @NotNull(message = "Role is required")
            Role role,

            // Optional recruiter onboarding fields
            String companyName,
            String designation
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record UserSummaryDto(
            Long id,
            String email,
            String fullName,
            String phone,
            Role role,
            Boolean active,
            LocalDateTime createdAt
    ) {}

    public record AuthResponse(
            String tokenType,
            String accessToken,
            UserSummaryDto user
    ) {}
}
