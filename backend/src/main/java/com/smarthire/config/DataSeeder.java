package com.smarthire.config;

import com.smarthire.entity.*;
import com.smarthire.entity.enums.*;
import com.smarthire.repository.*;
import com.smarthire.service.ExternalJobSyncService;
import com.smarthire.service.SkillService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
@Profile("!test")
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final InterviewRepository interviewRepository;
    private final SavedJobRepository savedJobRepository;
    private final NotificationRepository notificationRepository;
    private final ReportedContentRepository reportedContentRepository;
    private final SkillService skillService;
    private final ExternalJobSyncService externalJobSyncService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            migrateLegacyDemoEmails();
            externalJobSyncService.ensureMncDirectorySeeded();
            return;
        }

        // 1. Seed core skills
        Set<Skill> javaStack = skillService.resolveSkills(List.of("Java", "Spring Boot", "MySQL", "REST API", "React", "TypeScript", "Docker", "Git"));
        Set<Skill> frontendStack = skillService.resolveSkills(List.of("React", "TypeScript", "Tailwind CSS", "JavaScript", "Next.js", "REST API", "Figma"));
        Set<Skill> dataStack = skillService.resolveSkills(List.of("Python", "Machine Learning", "SQL", "Pandas", "TensorFlow", "AWS"));
        Set<Skill> cloudStack = skillService.resolveSkills(List.of("AWS", "Docker", "Kubernetes", "CI/CD", "Linux", "Python", "Java"));

        // 2. Admin account
        User admin = userRepository.save(User.builder()
                .fullName("Ananya Sharma")
                .email("admin@nexhire.io")
                .passwordHash(passwordEncoder.encode("Admin@123"))
                .phone("+91 98100 10001")
                .role(Role.ADMIN)
                .active(true)
                .build());

        // 3. Companies & Recruiters
        Company novaTech = companyRepository.save(Company.builder()
                .name("NovaTech Systems")
                .slug("novatech-systems")
                .industry("Cloud & Enterprise SaaS")
                .companySize("500-1000")
                .website("https://novatech-systems.example.com")
                .hrEmail("careers@novatech-systems.example.com")
                .headquarters("Bengaluru, India")
                .description("NovaTech builds AI-assisted cloud observability and fintech infrastructure powering high-throughput global enterprises.")
                .foundedYear(2018)
                .verified(true)
                .build());

        Company finPulse = companyRepository.save(Company.builder()
                .name("FinPulse Labs")
                .slug("finpulse-labs")
                .industry("FinTech & Payments")
                .companySize("200-500")
                .website("https://finpulse.example.com")
                .hrEmail("talent@finpulse.example.com")
                .headquarters("Hyderabad, India")
                .description("Next-generation UPI, merchant settlement, and real-time risk analytics platform.")
                .foundedYear(2020)
                .verified(true)
                .build());

        Company skyScale = companyRepository.save(Company.builder()
                .name("SkyScale AI")
                .slug("skyscale-ai")
                .industry("Artificial Intelligence")
                .companySize("51-200")
                .website("https://skyscale.example.com")
                .headquarters("Pune, India")
                .description("Applied generative AI and developer productivity tooling for modern engineering teams.")
                .foundedYear(2022)
                .verified(true)
                .build());

        Company orbitCloud = companyRepository.save(Company.builder()
                .name("OrbitCloud India")
                .slug("orbitcloud-india")
                .industry("DevOps & Infrastructure")
                .companySize("1000+")
                .website("https://orbitcloud.example.com")
                .headquarters("Gurugram, India")
                .description("Distributed edge computing and automated Kubernetes orchestration for enterprise workloads.")
                .foundedYear(2016)
                .verified(true)
                .build());

        User rec1User = userRepository.save(User.builder()
                .fullName("Vikram Malhotra")
                .email("recruiter@nexhire.io")
                .passwordHash(passwordEncoder.encode("Recruiter@123"))
                .phone("+91 98200 20002")
                .role(Role.RECRUITER)
                .active(true)
                .build());

        RecruiterProfile rec1 = recruiterProfileRepository.save(RecruiterProfile.builder()
                .user(rec1User)
                .company(novaTech)
                .designation("Lead Technical Recruiter")
                .department("Engineering Hiring")
                .bio("Hiring full-stack, Java Spring Boot, and cloud engineers across India.")
                .verified(true)
                .build());

        User rec2User = userRepository.save(User.builder()
                .fullName("Meera Nair")
                .email("meera@finpulse.io")
                .passwordHash(passwordEncoder.encode("Recruiter@123"))
                .phone("+91 98200 20003")
                .role(Role.RECRUITER)
                .active(true)
                .build());

        RecruiterProfile rec2 = recruiterProfileRepository.save(RecruiterProfile.builder()
                .user(rec2User)
                .company(finPulse)
                .designation("Talent Acquisition Partner")
                .department("Product & Data")
                .bio("Connecting early-career engineers and interns with FinPulse Labs.")
                .verified(true)
                .build());

        // 4. Students
        User student1User = userRepository.save(User.builder()
                .fullName("Aarav Patel")
                .email("student@nexhire.io")
                .passwordHash(passwordEncoder.encode("Student@123"))
                .phone("+91 98300 30003")
                .role(Role.STUDENT)
                .active(true)
                .build());

        StudentProfile student1 = StudentProfile.builder()
                .user(student1User)
                .headline("MCA Final Year | Java Spring Boot & React Full-Stack Developer")
                .bio("Passionate full-stack developer building scalable Spring Boot microservices and clean React + TypeScript interfaces.")
                .university("National Institute of Technology")
                .degree("Master of Computer Applications (MCA)")
                .fieldOfStudy("Computer Science")
                .graduationYear(2026)
                .cgpa(new BigDecimal("8.92"))
                .location("Bengaluru, India")
                .experienceYears(new BigDecimal("1.0"))
                .githubUrl("https://github.com/aaravpatel")
                .linkedinUrl("https://linkedin.com/in/aaravpatel")
                .openToWork(true)
                .profileCompletion(85)
                .skills(javaStack)
                .build();
        student1.getEducations().add(StudentEducation.builder()
                .studentProfile(student1)
                .institution("National Institute of Technology")
                .degree("Master of Computer Applications (MCA)")
                .fieldOfStudy("Computer Applications")
                .startYear(2024)
                .endYear(2026)
                .grade("8.92 CGPA")
                .build());
        student1.getExperiences().add(StudentExperience.builder()
                .studentProfile(student1)
                .title("Software Engineering Intern")
                .companyName("CloudBridge Solutions")
                .location("Remote")
                .startDate("2025-05")
                .endDate("2025-08")
                .currentlyWorking(false)
                .description("Built Spring Boot REST APIs and integrated JWT authentication with React dashboards.")
                .build());
        student1 = studentProfileRepository.save(student1);

        User student2User = userRepository.save(User.builder()
                .fullName("Priya Verma")
                .email("priya@nexhire.io")
                .passwordHash(passwordEncoder.encode("Student@123"))
                .phone("+91 98300 30004")
                .role(Role.STUDENT)
                .active(true)
                .build());

        StudentProfile student2 = studentProfileRepository.save(StudentProfile.builder()
                .user(student2User)
                .headline("Frontend Engineer & UI Systems Enthusiast")
                .bio("React, TypeScript, and Tailwind CSS specialist focused on accessible SaaS experiences.")
                .university("Delhi Technological University")
                .degree("B.Tech")
                .fieldOfStudy("Software Engineering")
                .graduationYear(2026)
                .cgpa(new BigDecimal("8.60"))
                .location("New Delhi, India")
                .experienceYears(new BigDecimal("0.5"))
                .openToWork(true)
                .profileCompletion(75)
                .skills(frontendStack)
                .build());

        // 5. Jobs
        Job job1 = createJobWithSkills(rec1, novaTech,
                "Junior Java Spring Boot Developer",
                "Join NovaTech Systems to design and ship high-throughput REST APIs, event-driven microservices, and MySQL-backed SaaS modules.",
                "Build resilient Spring Boot 3 services; Write clean JPA queries and unit tests; Collaborate with React frontend engineers.",
                "Proficiency in Java 21, Spring Boot, Spring Security, MySQL, and Git; Strong fundamentals in OOP and data structures.",
                "Bengaluru, India", WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.FRESHER,
                0, 2, new BigDecimal("700000"), new BigDecimal("1200000"), 4,
                new BigDecimal("7.50"), 2026,
                List.of("Java", "Spring Boot", "MySQL", "REST API", "Docker", "Git"));

        Job job2 = createJobWithSkills(rec1, novaTech,
                "Full Stack Engineering Intern (React + Java)",
                "6-month paid internship with pre-placement offer (PPO) opportunity working alongside senior architects on SmartCloud Portal.",
                "Develop reusable React + TypeScript UI components; Connect REST APIs and optimize database queries.",
                "Final-year MCA / B.Tech students with hands-on React, TypeScript, Java, or Spring Boot projects.",
                "Remote", WorkMode.REMOTE, EmploymentType.INTERNSHIP, ExperienceLevel.FRESHER,
                0, 1, new BigDecimal("360000"), new BigDecimal("540000"), 6,
                new BigDecimal("7.00"), 2026,
                List.of("React", "TypeScript", "Java", "Spring Boot", "Tailwind CSS", "MySQL"));

        Job job3 = createJobWithSkills(rec2, finPulse,
                "Frontend Engineer (React & TypeScript)",
                "Craft fast, intuitive merchant analytics and payout dashboards used by 150,000+ businesses across India.",
                "Build accessible UI systems with Tailwind CSS; Implement state management, data visualizations, and API caching.",
                "Strong JavaScript/TypeScript mastery, React hooks, REST API integration, and keen eye for design.",
                "Hyderabad, India", WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.JUNIOR,
                1, 3, new BigDecimal("900000"), new BigDecimal("1500000"), 2,
                null, null,
                List.of("React", "TypeScript", "Tailwind CSS", "JavaScript", "REST API", "Figma"));

        Job job4 = createJobWithSkills(rec2, skyScale,
                "Applied Machine Learning Intern",
                "Work on resume parsing, semantic candidate-job matching, and LLM evaluation pipelines.",
                "Train and evaluate NLP ranking models; Build Python FastAPI inference endpoints.",
                "Strong Python, Pandas, Machine Learning, and SQL skills.",
                "Pune, India", WorkMode.ONSITE, EmploymentType.INTERNSHIP, ExperienceLevel.FRESHER,
                0, 1, new BigDecimal("420000"), new BigDecimal("600000"), 3,
                new BigDecimal("8.00"), 2026,
                List.of("Python", "Machine Learning", "SQL", "Pandas", "TensorFlow"));

        Job job5 = createJobWithSkills(rec1, orbitCloud,
                "Cloud & DevOps Associate Engineer",
                "Automate CI/CD pipelines, manage containerized workloads, and monitor production Kubernetes clusters.",
                "Maintain Docker & Kubernetes deployments; Build observability dashboards on AWS.",
                "Experience with Linux, Docker, AWS, Git, and CI/CD pipelines.",
                "Gurugram, India", WorkMode.HYBRID, EmploymentType.FULL_TIME, ExperienceLevel.JUNIOR,
                1, 3, new BigDecimal("1000000"), new BigDecimal("1600000"), 2,
                null, null,
                List.of("AWS", "Docker", "Kubernetes", "CI/CD", "Linux", "Git"));

        Job job6 = createJobWithSkills(rec2, finPulse,
                "Backend Systems Engineer (Java Microservices)",
                "Architect low-latency payment reconciliation engines and real-time webhook delivery pipelines.",
                "Develop fault-tolerant Spring Boot services; Optimize MySQL indexing and Redis caching.",
                "2+ years in Java, Spring Boot, MySQL, Docker, and distributed systems.",
                "Bengaluru, India", WorkMode.ONSITE, EmploymentType.FULL_TIME, ExperienceLevel.MID,
                2, 5, new BigDecimal("1600000"), new BigDecimal("2400000"), 2,
                null, null,
                List.of("Java", "Spring Boot", "MySQL", "Microservices", "Docker", "AWS"));

        // 6. Sample application, interview, saved job, notifications
        Application app1 = applicationRepository.save(Application.builder()
                .job(job1)
                .studentProfile(student1)
                .coverLetter("I have built production-style Spring Boot + React + MySQL applications during my MCA and summer internship, and I am excited to contribute to NovaTech Systems.")
                .status(ApplicationStatus.INTERVIEW_SCHEDULED)
                .matchScore(100)
                .recruiterNotes("Strong Java & Spring Boot foundation; fast-tracked to technical round.")
                .build());

        Application app2 = applicationRepository.save(Application.builder()
                .job(job3)
                .studentProfile(student2)
                .coverLetter("Excited to bring my React and TypeScript design-system experience to FinPulse Labs.")
                .status(ApplicationStatus.SHORTLISTED)
                .matchScore(100)
                .build());

        interviewRepository.save(Interview.builder()
                .application(app1)
                .scheduledDate(LocalDate.now().plusDays(2))
                .startTime(LocalTime.of(11, 0))
                .durationMinutes(45)
                .mode(InterviewMode.ONLINE)
                .meetingLink("https://meet.google.com/nexhire-tech-round")
                .interviewerName("Vikram Malhotra & Senior Architect")
                .notes("Round 1: Core Java, Spring Boot architecture, and live SQL schema discussion.")
                .status(InterviewStatus.SCHEDULED)
                .build());

        savedJobRepository.save(SavedJob.builder()
                .studentProfile(student1)
                .job(job2)
                .build());

        notificationRepository.save(Notification.builder()
                .user(student1User)
                .title("Interview Scheduled: Junior Java Spring Boot Developer")
                .message("NovaTech Systems scheduled your technical interview in 2 days at 11:00 AM.")
                .type(NotificationType.INTERVIEW_SCHEDULED)
                .referenceId(app1.getId())
                .isRead(false)
                .build());

        notificationRepository.save(Notification.builder()
                .user(rec1User)
                .title("New High-Match Applicant")
                .message("Aarav Patel applied for Junior Java Spring Boot Developer with a 100% skill match.")
                .type(NotificationType.APPLICATION_UPDATE)
                .referenceId(app1.getId())
                .isRead(false)
                .build());

        reportedContentRepository.save(ReportedContent.builder()
                .reporter(student2User)
                .targetType(ReportTargetType.JOB)
                .targetId(job4.getId())
                .reason("Clarification on stipend range")
                .details("Listing mentions 4.2-6.0 LPA annualized; please confirm monthly internship stipend breakdown.")
                .status(ReportStatus.OPEN)
                .build());

        externalJobSyncService.ensureMncDirectorySeeded();
    }

    private void migrateLegacyDemoEmails() {
        Map<String, String> legacyToNexhire = Map.of(
                "admin@smarthire.io", "admin@nexhire.io",
                "recruiter@smarthire.io", "recruiter@nexhire.io",
                "student@smarthire.io", "student@nexhire.io",
                "priya@smarthire.io", "priya@nexhire.io"
        );
        legacyToNexhire.forEach((oldEmail, newEmail) -> {
            if (!userRepository.existsByEmailIgnoreCase(newEmail)) {
                userRepository.findByEmailIgnoreCase(oldEmail).ifPresent(user -> {
                    user.setEmail(newEmail);
                    userRepository.save(user);
                });
            }
        });
    }

    private Job createJobWithSkills(
            RecruiterProfile recruiter, Company company, String title, String desc,
            String resp, String reqs, String location, WorkMode workMode,
            EmploymentType empType, ExperienceLevel expLevel,
            int minExp, int maxExp, BigDecimal salMin, BigDecimal salMax, int openings,
            BigDecimal minCgpa, Integer eligibleGradYear,
            List<String> skillNames
    ) {
        Job job = Job.builder()
                .recruiterProfile(recruiter)
                .company(company)
                .title(title)
                .description(desc)
                .responsibilities(resp)
                .requirements(reqs)
                .location(location)
                .workMode(workMode)
                .employmentType(empType)
                .experienceLevel(expLevel)
                .minExperienceYears(minExp)
                .maxExperienceYears(maxExp)
                .salaryMin(salMin)
                .salaryMax(salMax)
                .currency("INR")
                .openings(openings)
                .minCgpa(minCgpa)
                .eligibleGradYear(eligibleGradYear)
                .deadline(LocalDate.now().plusDays(45))
                .status(JobStatus.ACTIVE)
                .viewsCount(42L)
                .build();

        for (int i = 0; i < skillNames.size(); i++) {
            Skill skill = skillService.resolveSingleSkill(skillNames.get(i));
            job.getJobSkills().add(JobSkill.builder()
                    .job(job)
                    .skill(skill)
                    .required(i < 4)
                    .build());
        }
        return jobRepository.save(job);
    }
}
