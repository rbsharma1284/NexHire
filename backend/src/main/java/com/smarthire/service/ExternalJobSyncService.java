package com.smarthire.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarthire.entity.*;
import com.smarthire.entity.enums.*;
import com.smarthire.repository.CompanyRepository;
import com.smarthire.repository.JobRepository;
import com.smarthire.repository.RecruiterProfileRepository;
import com.smarthire.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class ExternalJobSyncService {

    private static final String SYSTEM_AGGREGATOR_EMAIL = "feeds@smarthire.io";

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final JobRepository jobRepository;
    private final SkillService skillService;
    private final ResumeParserService resumeParserService;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    public record SyncResult(
            int syncedCount,
            int skippedDuplicates,
            String source,
            String message
    ) {}

    private record MncSeed(
            String key,
            String companyName,
            String slug,
            String industry,
            String size,
            String website,
            String hq,
            String companyDesc,
            String title,
            String description,
            String location,
            WorkMode workMode,
            EmploymentType employmentType,
            ExperienceLevel experienceLevel,
            BigDecimal salaryMin,
            BigDecimal salaryMax,
            String externalUrl,
            List<String> skills
    ) {}

    @Transactional
    public int ensureMncDirectorySeeded() {
        RecruiterProfile feedRecruiter = getOrCreateFeedRecruiter();
        List<MncSeed> seeds = List.of(
                new MncSeed(
                        "mnc-google-swe-india",
                        "Google India",
                        "google-india",
                        "Search, Cloud & AI",
                        "1000+",
                        "https://careers.google.com",
                        "Bengaluru / Hyderabad, India",
                        "Google builds AI-first cloud, search, Android, and developer platforms used by billions worldwide.",
                        "Software Engineer, University Graduate (India)",
                        "Design, develop, test, deploy, maintain, and improve large-scale distributed backend and full-stack software across Google Cloud and Core Systems.",
                        "Bengaluru, India",
                        WorkMode.HYBRID,
                        EmploymentType.FULL_TIME,
                        ExperienceLevel.FRESHER,
                        new BigDecimal("1800000"),
                        new BigDecimal("3200000"),
                        "https://www.google.com/about/careers/applications/jobs/results?location=India&jtype=ENGINEERING_AND_TECHNOLOGY&q=Software%20Engineer",
                        List.of("Java", "Python", "Data Structures", "Algorithms", "System Design", "Docker")
                ),
                new MncSeed(
                        "mnc-microsoft-sde-india",
                        "Microsoft India",
                        "microsoft-india",
                        "Enterprise Cloud & AI",
                        "1000+",
                        "https://jobs.careers.microsoft.com",
                        "Hyderabad / Bengaluru, India",
                        "Microsoft empowers every organization on the planet through Azure Cloud, Copilot AI, and enterprise engineering.",
                        "Software Engineer (Azure & Full Stack)",
                        "Build resilient cloud services, telemetry pipelines, and modern TypeScript/React developer experiences on Microsoft Azure.",
                        "Hyderabad, India",
                        WorkMode.HYBRID,
                        EmploymentType.FULL_TIME,
                        ExperienceLevel.FRESHER,
                        new BigDecimal("1600000"),
                        new BigDecimal("2800000"),
                        "https://jobs.careers.microsoft.com/global/en/search?q=Software%20Engineer&lc=India",
                        List.of("Java", "C#", "TypeScript", "React", "Azure", "REST API")
                ),
                new MncSeed(
                        "mnc-amazon-sde1-india",
                        "Amazon India",
                        "amazon-india",
                        "E-Commerce & AWS Cloud",
                        "1000+",
                        "https://www.amazon.jobs",
                        "Bengaluru / Chennai, India",
                        "Amazon powers global retail logistics, AWS cloud infrastructure, and high-scale distributed microservices.",
                        "Software Development Engineer (SDE-1 / Intern)",
                        "Own end-to-end architecture and implementation of low-latency Java microservices and AWS-native storage pipelines.",
                        "Bengaluru, India",
                        WorkMode.ONSITE,
                        EmploymentType.FULL_TIME,
                        ExperienceLevel.JUNIOR,
                        new BigDecimal("1500000"),
                        new BigDecimal("2600000"),
                        "https://www.amazon.jobs/en/search?base_category%5B%5D=software-development&loc_query=India",
                        List.of("Java", "AWS", "Microservices", "Data Structures", "Algorithms", "SQL")
                ),
                new MncSeed(
                        "mnc-tcs-digital-india",
                        "TCS (Tata Consultancy Services)",
                        "tcs-india",
                        "IT Services & Digital Transformation",
                        "1000+",
                        "https://www.tcs.com/careers",
                        "Mumbai / Pune / Noida, India",
                        "India's largest IT services and enterprise consulting organization delivering global digital transformation.",
                        "TCS Digital / Prime Java Full-Stack Engineer",
                        "Develop enterprise Spring Boot REST APIs, React UI portals, and MySQL data platforms for global banking and retail clients.",
                        "Pune / Noida, India",
                        WorkMode.HYBRID,
                        EmploymentType.FULL_TIME,
                        ExperienceLevel.FRESHER,
                        new BigDecimal("700000"),
                        new BigDecimal("1150000"),
                        "https://ibegin.tcsapps.com/",
                        List.of("Java", "Spring Boot", "React", "MySQL", "Git", "REST API")
                ),
                new MncSeed(
                        "mnc-infosys-sp-india",
                        "Infosys",
                        "infosys-india",
                        "Enterprise Technology & Consulting",
                        "1000+",
                        "https://www.infosys.com/careers",
                        "Bengaluru / Mysuru, India",
                        "Global leader in next-generation digital services, cloud migration, and AI platforms (Infosys Topaz).",
                        "Specialist Programmer (Full Stack & Cloud)",
                        "Engineer cloud-native Java/Python microservices, CI/CD pipelines, and responsive web applications across global engagements.",
                        "Bengaluru, India",
                        WorkMode.HYBRID,
                        EmploymentType.FULL_TIME,
                        ExperienceLevel.FRESHER,
                        new BigDecimal("850000"),
                        new BigDecimal("1300000"),
                        "https://career.infosys.com/joblist",
                        List.of("Java", "Spring Boot", "Python", "Docker", "MySQL", "CI/CD")
                ),
                new MncSeed(
                        "mnc-flipkart-sde-india",
                        "Flipkart",
                        "flipkart-india",
                        "E-Commerce & Supply Chain Tech",
                        "1000+",
                        "https://www.flipkartcareers.com",
                        "Bengaluru, India",
                        "India's leading commerce technology company solving scale challenges across search, payments, and logistics.",
                        "SDE-1 / Engineering Intern (Platform & UI)",
                        "Build high-concurrency checkout services and lightning-fast React storefronts serving millions of daily shoppers.",
                        "Bengaluru, India",
                        WorkMode.HYBRID,
                        EmploymentType.INTERNSHIP,
                        ExperienceLevel.FRESHER,
                        new BigDecimal("600000"),
                        new BigDecimal("1400000"),
                        "https://www.flipkartcareers.com/#!/joblist",
                        List.of("Java", "React", "TypeScript", "Kafka", "MySQL", "System Design")
                )
        );

        int inserted = 0;
        for (MncSeed seed : seeds) {
            Optional<Job> existingOpt = jobRepository.findByExternalJobKey(seed.key());
            if (existingOpt.isPresent()) {
                Job existing = existingOpt.get();
                if (!Objects.equals(existing.getExternalApplyUrl(), seed.externalUrl())) {
                    existing.setExternalApplyUrl(seed.externalUrl());
                    jobRepository.save(existing);
                }
                continue;
            }
            Company company = findOrCreateCompany(
                    seed.companyName(), seed.slug(), seed.industry(),
                    seed.size(), seed.website(), seed.hq(), seed.companyDesc(), true
            );

            Job job = Job.builder()
                    .recruiterProfile(feedRecruiter)
                    .company(company)
                    .title(seed.title())
                    .description(seed.description())
                    .responsibilities("Apply directly on the official " + seed.companyName() + " career portal after reviewing your SmartHire Skill Match & Readiness breakdown.")
                    .requirements("Review matched and missing skills above before submitting your application on " + seed.companyName() + "'s career site.")
                    .location(seed.location())
                    .workMode(seed.workMode())
                    .employmentType(seed.employmentType())
                    .experienceLevel(seed.experienceLevel())
                    .minExperienceYears(0)
                    .maxExperienceYears(seed.experienceLevel() == ExperienceLevel.JUNIOR ? 3 : 1)
                    .salaryMin(seed.salaryMin())
                    .salaryMax(seed.salaryMax())
                    .currency("INR")
                    .openings(5)
                    .deadline(LocalDate.now().plusDays(60))
                    .status(JobStatus.ACTIVE)
                    .externalApplyUrl(seed.externalUrl())
                    .sourceType("MNC_PORTAL")
                    .externalJobKey(seed.key())
                    .viewsCount(120L)
                    .build();

            attachSkills(job, seed.skills());
            jobRepository.save(job);
            inserted++;
        }
        return inserted;
    }

    @Transactional
    public SyncResult syncLivePublicJobs() {
        ensureMncDirectorySeeded();
        RecruiterProfile feedRecruiter = getOrCreateFeedRecruiter();
        RestClient client = RestClient.create();

        // Try Remotive public remote tech jobs API first, fallback to Arbeitnow
        try {
            String rawJson = client.get()
                    .uri("https://remotive.com/api/remote-jobs?limit=40")
                    .retrieve()
                    .body(String.class);

            if (rawJson != null && !rawJson.isBlank()) {
                JsonNode root = objectMapper.readTree(rawJson);
                JsonNode jobsNode = root.path("jobs");
                if (jobsNode.isArray() && !jobsNode.isEmpty()) {
                    return importRemotiveJobs(jobsNode, feedRecruiter);
                }
            }
        } catch (Exception ex) {
            log.warn("Remotive API sync unavailable ({}), trying Arbeitnow fallback...", ex.getMessage());
        }

        try {
            String rawJson = client.get()
                    .uri("https://www.arbeitnow.com/api/job-board-api")
                    .retrieve()
                    .body(String.class);

            if (rawJson != null && !rawJson.isBlank()) {
                JsonNode root = objectMapper.readTree(rawJson);
                JsonNode dataNode = root.path("data");
                if (dataNode.isArray() && !dataNode.isEmpty()) {
                    return importArbeitnowJobs(dataNode, feedRecruiter);
                }
            }
        } catch (Exception ex) {
            log.warn("Arbeitnow API sync unavailable: {}", ex.getMessage());
            return new SyncResult(0, 0, "OFFLINE_FALLBACK",
                    "Live external job APIs are unreachable right now (offline/timeout). Verified MNC career portals remain active.");
        }

        return new SyncResult(0, 0, "PUBLIC_API", "No new external jobs returned from public feed.");
    }

    private SyncResult importRemotiveJobs(JsonNode jobsNode, RecruiterProfile feedRecruiter) {
        int synced = 0;
        int skipped = 0;

        for (int i = 0; i < jobsNode.size() && synced < 10; i++) {
            JsonNode node = jobsNode.get(i);
            String category = node.path("category").asText("").toLowerCase(Locale.ROOT);
            if (!category.contains("software") && !category.contains("information technology")
                    && !category.contains("devops") && !category.contains("data") && !category.contains("qa")) {
                continue;
            }
            String extKey = "remotive-" + node.path("id").asText();
            if (jobRepository.existsByExternalJobKey(extKey)) {
                skipped++;
                continue;
            }
            String title = node.path("title").asText("Software Developer");
            String companyName = node.path("company_name").asText("Global Tech Partner");
            String location = node.path("candidate_required_location").asText("Remote");
            if (location.isBlank()) location = "Remote";
            String applyUrl = node.path("url").asText("");
            if (applyUrl.isBlank()) continue;

            String plainDesc = stripHtml(node.path("description").asText(""));
            if (plainDesc.length() > 2200) plainDesc = plainDesc.substring(0, 2197) + "...";

            String jobTypeStr = node.path("job_type").asText("").toLowerCase(Locale.ROOT);
            EmploymentType empType = jobTypeStr.contains("intern") ? EmploymentType.INTERNSHIP
                    : jobTypeStr.contains("contract") ? EmploymentType.CONTRACT
                    : jobTypeStr.contains("part") ? EmploymentType.PART_TIME
                    : EmploymentType.FULL_TIME;

            Company company = findOrCreateCompany(
                    companyName,
                    slugify(companyName),
                    node.path("category").asText("Software Engineering"),
                    "Global Remote",
                    applyUrl,
                    location,
                    "Synced via SmartHire Live Tech Feed (" + companyName + ").",
                    false
            );

            List<String> extractedSkills = resumeParserService.extractSkills(title + "\n" + plainDesc);
            if (extractedSkills.isEmpty()) {
                extractedSkills = List.of("JavaScript", "React", "REST API", "Git");
            }

            Job job = Job.builder()
                    .recruiterProfile(feedRecruiter)
                    .company(company)
                    .title(truncate(title, 175))
                    .description(plainDesc.isBlank() ? title + " at " + companyName : plainDesc)
                    .location(truncate(location, 145))
                    .workMode(WorkMode.REMOTE)
                    .employmentType(empType)
                    .experienceLevel(ExperienceLevel.JUNIOR)
                    .minExperienceYears(0)
                    .maxExperienceYears(3)
                    .currency("USD")
                    .openings(2)
                    .deadline(LocalDate.now().plusDays(30))
                    .status(JobStatus.ACTIVE)
                    .externalApplyUrl(applyUrl)
                    .sourceType("LIVE_FEED")
                    .externalJobKey(extKey)
                    .viewsCount(0L)
                    .build();

            attachSkills(job, extractedSkills.stream().limit(6).toList());
            jobRepository.save(job);
            synced++;
        }
        return new SyncResult(synced, skipped, "Remotive Public API",
                "Synced " + synced + " live tech jobs (" + skipped + " already present).");
    }

    private SyncResult importArbeitnowJobs(JsonNode dataNode, RecruiterProfile feedRecruiter) {
        int synced = 0;
        int skipped = 0;
        int limit = Math.min(10, dataNode.size());

        for (int i = 0; i < limit; i++) {
            JsonNode node = dataNode.get(i);
            String slug = node.path("slug").asText("");
            if (slug.isBlank()) continue;
            String extKey = "arbeitnow-" + truncate(slug, 150);
            if (jobRepository.existsByExternalJobKey(extKey)) {
                skipped++;
                continue;
            }
            String title = node.path("title").asText("Software Engineer");
            String companyName = node.path("company_name").asText("Tech Employer");
            String location = node.path("location").asText("Remote");
            String applyUrl = node.path("url").asText("");
            if (applyUrl.isBlank()) continue;

            boolean remote = node.path("remote").asBoolean(false);
            String plainDesc = stripHtml(node.path("description").asText(""));
            if (plainDesc.length() > 2200) plainDesc = plainDesc.substring(0, 2197) + "...";

            Company company = findOrCreateCompany(
                    companyName,
                    slugify(companyName),
                    "Technology",
                    "Enterprise",
                    applyUrl,
                    location,
                    "Synced via SmartHire Live Job Feed.",
                    false
            );

            List<String> extractedSkills = resumeParserService.extractSkills(title + "\n" + plainDesc);
            if (extractedSkills.isEmpty()) {
                extractedSkills = List.of("Java", "JavaScript", "SQL", "Git");
            }

            Job job = Job.builder()
                    .recruiterProfile(feedRecruiter)
                    .company(company)
                    .title(truncate(title, 175))
                    .description(plainDesc.isBlank() ? title + " at " + companyName : plainDesc)
                    .location(truncate(location, 145))
                    .workMode(remote ? WorkMode.REMOTE : WorkMode.HYBRID)
                    .employmentType(EmploymentType.FULL_TIME)
                    .experienceLevel(ExperienceLevel.JUNIOR)
                    .minExperienceYears(0)
                    .maxExperienceYears(3)
                    .currency("INR")
                    .openings(2)
                    .deadline(LocalDate.now().plusDays(30))
                    .status(JobStatus.ACTIVE)
                    .externalApplyUrl(applyUrl)
                    .sourceType("LIVE_FEED")
                    .externalJobKey(extKey)
                    .viewsCount(0L)
                    .build();

            attachSkills(job, extractedSkills.stream().limit(6).toList());
            jobRepository.save(job);
            synced++;
        }
        return new SyncResult(synced, skipped, "Arbeitnow Public API",
                "Synced " + synced + " live jobs (" + skipped + " already present).");
    }

    private RecruiterProfile getOrCreateFeedRecruiter() {
        User user = userRepository.findByEmailIgnoreCase(SYSTEM_AGGREGATOR_EMAIL)
                .orElseGet(() -> userRepository.save(User.builder()
                        .fullName("SmartHire Partner Network")
                        .email(SYSTEM_AGGREGATOR_EMAIL)
                        .passwordHash(passwordEncoder.encode(UUID.randomUUID().toString()))
                        .role(Role.RECRUITER)
                        .active(true)
                        .build()));

        return recruiterProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> recruiterProfileRepository.save(RecruiterProfile.builder()
                        .user(user)
                        .designation("Official Career Portal & Feed Aggregator")
                        .department("Global Partner Network")
                        .verified(true)
                        .build()));
    }

    private Company findOrCreateCompany(
            String name, String slug, String industry, String size,
            String website, String hq, String desc, boolean verified
    ) {
        return companyRepository.findBySlug(slug)
                .orElseGet(() -> companyRepository.save(Company.builder()
                        .name(truncate(name, 155))
                        .slug(slug)
                        .industry(industry)
                        .companySize(size)
                        .website(website)
                        .headquarters(hq)
                        .description(desc)
                        .verified(verified)
                        .build()));
    }

    private void attachSkills(Job job, List<String> skillNames) {
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < skillNames.size(); i++) {
            String raw = skillNames.get(i);
            if (raw == null || raw.isBlank() || !seen.add(raw.toLowerCase(Locale.ROOT))) continue;
            Skill skill = skillService.resolveSingleSkill(raw);
            job.getJobSkills().add(JobSkill.builder()
                    .job(job)
                    .skill(skill)
                    .required(i < 4)
                    .build());
        }
    }

    private String stripHtml(String html) {
        if (html == null) return "";
        return html
                .replaceAll("(?i)<br\\s*/?>", "\n")
                .replaceAll("(?i)</p>|</li>", "\n")
                .replaceAll("<[^>]*>", " ")
                .replace("&amp;", "&")
                .replace("&nbsp;", " ")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replaceAll("[ \\t]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }

    private String slugify(String name) {
        String base = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("[^\\w\\s-]", "")
                .trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[-\\s]+", "-");
        return base.isEmpty() ? "partner-" + UUID.randomUUID().toString().substring(0, 6) : truncate(base, 160);
    }

    private String truncate(String val, int max) {
        if (val == null) return "";
        return val.length() <= max ? val : val.substring(0, max);
    }
}
