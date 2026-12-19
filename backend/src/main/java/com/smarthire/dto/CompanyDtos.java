package com.smarthire.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public class CompanyDtos {

    public record CompanyDto(
            Long id,
            String name,
            String slug,
            String industry,
            String companySize,
            String website,
            @Email(message = "Invalid HR email format")
            String hrEmail,
            String headquarters,
            String description,
            String logoUrl,
            Integer foundedYear,
            Boolean verified,
            long activeJobsCount,
            LocalDateTime createdAt
    ) {}

    public record UpdateCompanyRequest(
            @NotBlank(message = "Company name is required")
            @Size(max = 160)
            String name,
            String industry,
            String companySize,
            String website,
            @Email(message = "Invalid HR email format")
            String hrEmail,
            String headquarters,
            String description,
            String logoUrl,
            Integer foundedYear
    ) {}
}
