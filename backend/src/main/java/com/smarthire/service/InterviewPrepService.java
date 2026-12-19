package com.smarthire.service;

import com.smarthire.dto.FeatureDtos;
import com.smarthire.entity.Job;
import com.smarthire.entity.JobSkill;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class InterviewPrepService {

    private final JobRepository jobRepository;

    private static final Map<String, FeatureDtos.PrepQuestionDto> SKILL_QUESTION_BANK = Map.ofEntries(
            Map.entry("java", new FeatureDtos.PrepQuestionDto(
                    "Technical", "Java",
                    "Explain how HashMap works internally in Java 8+ (hashing, collisions, treeification) and why immutability matters for keys.",
                    "Cover equals()/hashCode() contract, bucket linked-list -> Red-Black tree threshold (8), and String/Integer keys."
            )),
            Map.entry("spring boot", new FeatureDtos.PrepQuestionDto(
                    "Technical", "Spring Boot",
                    "Walk through the request lifecycle in Spring Boot with Spring Security JWT filter, Controller, Service, and @Transactional.",
                    "Mention OncePerRequestFilter, SecurityContextHolder, @RestControllerAdvice, and proxy-based transaction boundaries."
            )),
            Map.entry("mysql", new FeatureDtos.PrepQuestionDto(
                    "Technical", "MySQL",
                    "How do B-Tree composite indexes work in MySQL, and how do you diagnose a slow query using EXPLAIN?",
                    "Discuss leftmost prefix rule, covering indexes, avoiding SELECT *, and N+1 query mitigation in JPA."
            )),
            Map.entry("sql", new FeatureDtos.PrepQuestionDto(
                    "Technical", "SQL",
                    "Compare INNER JOIN, LEFT JOIN, and window functions (ROW_NUMBER / RANK) with a practical reporting example.",
                    "Highlight NULL handling in outer joins and partitioning without collapsing rows."
            )),
            Map.entry("react", new FeatureDtos.PrepQuestionDto(
                    "Technical", "React",
                    "How do useEffect cleanup, dependency arrays, and memoization (useMemo/useCallback) prevent stale closures and re-renders?",
                    "Give a real example like debounced API search or aborting stale fetch requests."
            )),
            Map.entry("typescript", new FeatureDtos.PrepQuestionDto(
                    "Technical", "TypeScript",
                    "How do discriminated unions, generics, and utility types (Partial, Pick, Omit) improve API contract safety?",
                    "Show how typed Axios responses catch backend-frontend mismatches at compile time."
            )),
            Map.entry("rest api", new FeatureDtos.PrepQuestionDto(
                    "Architecture", "REST API",
                    "Design idempotent REST endpoints with proper HTTP status codes (201, 400, 401, 403, 409) and pagination.",
                    "Mention DTO projection, validation annotations, and unique constraints for duplicate prevention."
            )),
            Map.entry("docker", new FeatureDtos.PrepQuestionDto(
                    "DevOps", "Docker",
                    "How do multi-stage Docker builds shrink Spring Boot / React images and keep secrets out of image layers?",
                    "Discuss builder vs runtime stages, .dockerignore, and runtime env injection."
            )),
            Map.entry("aws", new FeatureDtos.PrepQuestionDto(
                    "Cloud", "AWS",
                    "How would you deploy a full-stack Spring Boot + React + MySQL app on AWS with zero-downtime updates?",
                    "Cover ALB, ECS/EC2, RDS Multi-AZ, S3/CloudFront, and Secrets Manager."
            )),
            Map.entry("python", new FeatureDtos.PrepQuestionDto(
                    "Technical", "Python",
                    "Explain Python's GIL, list comprehensions vs generators, and when to use async FastAPI endpoints.",
                    "Mention memory efficiency of generators and I/O-bound concurrency."
            )),
            Map.entry("data structures", new FeatureDtos.PrepQuestionDto(
                    "DSA", "Data Structures",
                    "Given a stream of job applications, how would you maintain the top-K highest skill-match candidates efficiently?",
                    "Use a Min-Heap of size K for O(N log K) complexity."
            ))
    );

    @Transactional(readOnly = true)
    public FeatureDtos.InterviewPrepResponse getPrepForJob(Long jobId) {
        Job job = jobRepository.findDetailedById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));

        List<String> focusTopics = job.getJobSkills().stream()
                .map(js -> js.getSkill().getName())
                .toList();

        List<FeatureDtos.PrepQuestionDto> questions = new ArrayList<>();
        Set<String> seen = new HashSet<>();

        for (JobSkill js : job.getJobSkills()) {
            String key = js.getSkill().getName().trim().toLowerCase(Locale.ROOT);
            FeatureDtos.PrepQuestionDto matched = SKILL_QUESTION_BANK.get(key);
            if (matched != null && seen.add(matched.topic())) {
                questions.add(matched);
            }
        }

        if (questions.isEmpty()) {
            questions.add(SKILL_QUESTION_BANK.get("rest api"));
            questions.add(SKILL_QUESTION_BANK.get("data structures"));
        }

        questions.add(new FeatureDtos.PrepQuestionDto(
                "System Design",
                job.getCompany().getName() + " Context",
                "If you had to scale " + job.getTitle() + " systems at " + job.getCompany().getName()
                        + " for 10x traffic, what bottlenecks would you fix first?",
                "Discuss database indexing, caching (Redis), async processing, and observability."
        ));

        questions.add(new FeatureDtos.PrepQuestionDto(
                "Behavioral / HR",
                "STAR Story",
                "Tell me about a challenging bug or architectural trade-off in a project you built, and what you learned.",
                "Structure using Situation -> Task -> Action -> Quantified Result."
        ));

        List<String> checklist = List.of(
                "Review your " + job.getCompany().getName() + " company overview & recent products (" + Optional.ofNullable(job.getCompany().getIndustry()).orElse("Tech") + ").",
                "Prepare a 90-second walkthrough of your strongest project using " + (focusTopics.isEmpty() ? "your core tech stack" : String.join(", ", focusTopics.stream().limit(4).toList())) + ".",
                "Test your microphone, camera, and quiet workspace 15 minutes before the slot.",
                "Keep 2 thoughtful questions ready to ask the interviewer about engineering culture and onboarding."
        );

        return new FeatureDtos.InterviewPrepResponse(
                job.getId(),
                job.getTitle(),
                job.getCompany().getName(),
                focusTopics,
                questions,
                checklist
        );
    }
}
