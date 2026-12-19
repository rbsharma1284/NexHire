package com.smarthire;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarthire.dto.*;
import com.smarthire.entity.User;
import com.smarthire.entity.enums.*;
import com.smarthire.repository.UserRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SmartHireWorkflowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void ensureAdmin() {
        if (!userRepository.existsByEmailIgnoreCase("admin-test@smarthire.io")) {
            userRepository.save(User.builder()
                    .fullName("Test Admin")
                    .email("admin-test@smarthire.io")
                    .passwordHash(passwordEncoder.encode("Admin@123"))
                    .role(Role.ADMIN)
                    .active(true)
                    .build());
        }
    }

    @Test
    void fullEndToEndRecruitmentLifecycleAndRbac() throws Exception {
        // 1. Register Student
        var studentReg = new AuthDtos.RegisterRequest(
                "Test Student", "stu1@smarthire.io", "Pass@123", "+919900112233", Role.STUDENT, null, null);
        MvcResult stuRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(studentReg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("STUDENT"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andReturn();
        String studentToken = objectMapper.readTree(stuRes.getResponse().getContentAsString()).get("accessToken").asText();

        // Duplicate email check -> 409 Conflict
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(studentReg)))
                .andExpect(status().isConflict());

        // 2. Register Recruiter
        var recReg = new AuthDtos.RegisterRequest(
                "Test Recruiter", "rec1@smarthire.io", "Pass@123", null, Role.RECRUITER, "ApexTech", "Hiring Lead");
        MvcResult recRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(recReg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("RECRUITER"))
                .andReturn();
        String recruiterToken = objectMapper.readTree(recRes.getResponse().getContentAsString()).get("accessToken").asText();

        // Update company with HR email and test SMTP endpoint
        var companyReq = new CompanyDtos.UpdateCompanyRequest(
                "ApexTech", "SaaS", "51-200", "https://apextech.example.com",
                "hr@apextech.example.com", "Bengaluru", "Cloud software", null, 2021);
        mockMvc.perform(put("/api/recruiter/company")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(companyReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hrEmail").value("hr@apextech.example.com"));

        mockMvc.perform(post("/api/recruiter/company/test-email")
                        .header("Authorization", "Bearer " + recruiterToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipient").value("hr@apextech.example.com"));

        // 3. RBAC enforcement: Student cannot post jobs or access admin dashboard
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/recruiter/dashboard")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());

        // 4. Upload & parse PDF resume as Student
        byte[] pdfBytes = createSampleResumePdf("Test Student - MCA National Institute of Technology\nSkills: Java, Spring Boot, React, MySQL, Docker");
        MockMultipartFile resumeFile = new MockMultipartFile("file", "student_resume.pdf", "application/pdf", pdfBytes);
        MvcResult uploadRes = mockMvc.perform(multipart("/api/student/resumes")
                        .file(resumeFile)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fileType").value("PDF"))
                .andReturn();

        JsonNode resumeNode = objectMapper.readTree(uploadRes.getResponse().getContentAsString());
        long resumeId = resumeNode.get("id").asLong();
        List<String> parsedSkills = objectMapper.convertValue(resumeNode.get("parsedSkills"),
                objectMapper.getTypeFactory().constructCollectionType(List.class, String.class));
        assertThat(parsedSkills).contains("Java", "Spring Boot", "React", "MySQL", "Docker");

        // Confirm extracted skills into student profile
        mockMvc.perform(post("/api/student/resumes/" + resumeId + "/confirm-skills")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(List.of("Java", "Spring Boot", "MySQL"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skills").isArray());

        // 5. Recruiter posts a Job requiring Java, Spring Boot, MySQL, React
        var jobReq = new JobDtos.CreateOrUpdateJobRequest(
                "Backend Java Engineer",
                "Build Spring Boot REST APIs and MySQL microservices.",
                "Design APIs",
                "Java and Spring Boot",
                "Bengaluru",
                WorkMode.HYBRID,
                EmploymentType.FULL_TIME,
                ExperienceLevel.FRESHER,
                0, 2,
                new BigDecimal("800000"), new BigDecimal("1200000"),
                "INR", 2, new BigDecimal("7.50"), 2026, LocalDate.now().plusDays(30), JobStatus.ACTIVE,
                null,
                List.of(
                        new JobDtos.JobSkillDto("Java", true),
                        new JobDtos.JobSkillDto("Spring Boot", true),
                        new JobDtos.JobSkillDto("MySQL", true),
                        new JobDtos.JobSkillDto("React", false)
                )
        );

        MvcResult jobRes = mockMvc.perform(post("/api/recruiter/jobs")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(jobReq)))
                .andExpect(status().isCreated())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        // Public keyword search across title, description, company, and skills
        mockMvc.perform(get("/api/jobs").param("keyword", "Spring"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        // Student views recommended jobs -> expects transparent matchPercentage > 0
        mockMvc.perform(get("/api/student/recommended-jobs")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].matchPercentage").value(86));

        // 6. Student applies once (201), duplicate apply rejected (409)
        var applyReq = new ApplicationDtos.ApplyJobRequest(jobId, resumeId, "Excited to join ApexTech!");
        MvcResult appRes = mockMvc.perform(post("/api/student/applications")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(applyReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("APPLIED"))
                .andReturn();
        long applicationId = objectMapper.readTree(appRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/student/applications")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(applyReq)))
                .andExpect(status().isConflict());

        // 7. Recruiter shortlists and schedules interview
        mockMvc.perform(patch("/api/recruiter/applicants/" + applicationId + "/status")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ApplicationDtos.UpdateApplicationStatusRequest(ApplicationStatus.SHORTLISTED, "Great fit"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHORTLISTED"));

        var interviewReq = new InterviewDtos.ScheduleInterviewRequest(
                applicationId, LocalDate.now().plusDays(3), LocalTime.of(10, 30),
                45, InterviewMode.ONLINE, "https://meet.google.com/abc-xyz", null, "Lead Engineer", "Round 1");
        mockMvc.perform(post("/api/recruiter/interviews")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(interviewReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SCHEDULED"));

        // Student sees scheduled interview & notifications
        mockMvc.perform(get("/api/student/interviews")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].jobTitle").value("Backend Java Engineer"));

        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(3));

        // 8. Admin login & analytics
        MvcResult adminLoginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest("admin-test@smarthire.io", "Admin@123"))))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = objectMapper.readTree(adminLoginRes.getResponse().getContentAsString()).get("accessToken").asText();

        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeJobs").value(1))
                .andExpect(jsonPath("$.totalApplications").value(1));

        // 9. Recruiter posts an External Career Site job & Student tracks it
        var extJobReq = new JobDtos.CreateOrUpdateJobRequest(
                "Cloud Graduate Engineer (External)",
                "Apply via official company career site.",
                "Cloud services", "Java", "Hyderabad",
                WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.FRESHER,
                0, 1, new BigDecimal("1400000"), new BigDecimal("2200000"),
                "INR", 3, null, null, LocalDate.now().plusDays(30), JobStatus.ACTIVE,
                "https://careers.example.com/cloud-grad",
                List.of(new JobDtos.JobSkillDto("Java", true))
        );
        MvcResult extRes = mockMvc.perform(post("/api/recruiter/jobs")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(extJobReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sourceType").value("EXTERNAL_LINK"))
                .andExpect(jsonPath("$.externalApplyUrl").value("https://careers.example.com/cloud-grad"))
                .andReturn();
        long extJobId = objectMapper.readTree(extRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/student/applications")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ApplicationDtos.ApplyJobRequest(extJobId, null, "Applied via external career portal"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("APPLIED"));

        // 10. ATS Resume Analyzer, Interview Prep, & In-App Messaging
        mockMvc.perform(post("/api/student/ats-analyze")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new FeatureDtos.AtsAnalyzeRequest(jobId, resumeId, null))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.atsScore").isNumber())
                .andExpect(jsonPath("$.matchedKeywords").isArray());

        mockMvc.perform(get("/api/jobs/" + jobId + "/interview-prep"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions").isArray())
                .andExpect(jsonPath("$.checklist").isArray());

        mockMvc.perform(post("/api/applications/" + applicationId + "/messages")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new FeatureDtos.SendMessageRequest("Please join 10 minutes early for the technical round."))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value("Please join 10 minutes early for the technical round."));

        mockMvc.perform(get("/api/applications/" + applicationId + "/messages")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].senderRole").value("RECRUITER"));
    }

    private byte[] createSampleResumePdf(String text) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.newLineAtOffset(50, 700);
                for (String line : text.split("\n")) {
                    cs.showText(line);
                    cs.newLineAtOffset(0, -18);
                }
                cs.endText();
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
