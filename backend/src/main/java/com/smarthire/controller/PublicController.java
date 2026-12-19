package com.smarthire.controller;

import com.smarthire.dto.AdminDtos;
import com.smarthire.dto.CompanyDtos;
import com.smarthire.dto.PageResponse;
import com.smarthire.service.AdminService;
import com.smarthire.service.CompanyAndRecruiterService;
import com.smarthire.service.SkillService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class PublicController {

    private final AdminService adminService;
    private final CompanyAndRecruiterService companyService;
    private final SkillService skillService;

    @GetMapping("/api/public/stats")
    public ResponseEntity<AdminDtos.PublicStatsDto> getPublicStats() {
        return ResponseEntity.ok(adminService.getPublicStats());
    }

    @GetMapping("/api/companies/top")
    public ResponseEntity<List<CompanyDtos.CompanyDto>> getTopCompanies() {
        return ResponseEntity.ok(companyService.getTopCompanies());
    }

    @GetMapping("/api/companies")
    public ResponseEntity<PageResponse<CompanyDtos.CompanyDto>> getCompanies(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(companyService.getCompanies(search, page, size));
    }

    @GetMapping("/api/companies/{id}")
    public ResponseEntity<CompanyDtos.CompanyDto> getCompanyById(@PathVariable Long id) {
        return ResponseEntity.ok(companyService.getCompanyById(id));
    }

    @GetMapping("/api/skills")
    public ResponseEntity<List<String>> searchSkills(@RequestParam(required = false) String q) {
        return ResponseEntity.ok(skillService.searchSkills(q));
    }
}
