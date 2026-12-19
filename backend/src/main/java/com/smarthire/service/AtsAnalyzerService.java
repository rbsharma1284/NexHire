package com.smarthire.service;

import com.smarthire.dto.FeatureDtos;
import com.smarthire.entity.Job;
import com.smarthire.entity.JobSkill;
import com.smarthire.entity.Resume;
import com.smarthire.entity.Skill;
import com.smarthire.entity.StudentProfile;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.repository.JobRepository;
import com.smarthire.repository.ResumeRepository;
import com.smarthire.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AtsAnalyzerService {

    private static final List<String> ACTION_VERBS = List.of(
            "built", "designed", "developed", "implemented", "architected", "optimized",
            "deployed", "led", "managed", "created", "automated", "engineered",
            "integrated", "reduced", "improved", "launched", "tested", "delivered"
    );

    private static final Set<String> STOP_WORDS = Set.of(
            "with", "that", "this", "from", "your", "will", "have", "more", "about",
            "work", "team", "role", "into", "using", "across", "strong", "good",
            "years", "year", "experience", "required", "preferred", "skills", "join"
    );

    private final JobRepository jobRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final ResumeRepository resumeRepository;

    @Transactional(readOnly = true)
    public FeatureDtos.AtsAnalysisResponse analyze(Long studentUserId, FeatureDtos.AtsAnalyzeRequest req) {
        StudentProfile student = studentProfileRepository.findDetailedByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        Job job = jobRepository.findDetailedById(req.jobId())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));

        String resumeName = "SmartHire Profile";
        String resumeText = req.customResumeText() != null ? req.customResumeText().trim() : "";

        if (resumeText.isBlank()) {
            Resume resume = null;
            if (req.resumeId() != null) {
                resume = resumeRepository.findByIdAndStudentProfileId(req.resumeId(), student.getId())
                        .orElseThrow(() -> new ResourceNotFoundException("Resume not found"));
            } else {
                resume = resumeRepository.findFirstByStudentProfileIdAndIsDefaultTrue(student.getId()).orElse(null);
            }
            if (resume != null && resume.getRawText() != null && !resume.getRawText().isBlank()) {
                resumeName = resume.getFileName();
                resumeText = resume.getRawText();
            } else {
                resumeText = buildSyntheticProfileText(student);
            }
        } else {
            resumeName = "Custom Pasted Resume";
        }

        String lowerResume = resumeText.toLowerCase(Locale.ROOT);
        int wordCount = resumeText.isBlank() ? 0 : resumeText.trim().split("\\s+").length;

        // Collect target keywords from job skills + important JD nouns
        LinkedHashMap<String, Boolean> keywordWeights = new LinkedHashMap<>();
        for (JobSkill js : job.getJobSkills()) {
            keywordWeights.put(js.getSkill().getName(), Boolean.TRUE.equals(js.getRequired()));
        }
        extractJdKeywords(job).forEach(k -> keywordWeights.putIfAbsent(k, false));

        List<String> matched = new ArrayList<>();
        List<String> missing = new ArrayList<>();
        int totalWeight = 0;
        int matchedWeight = 0;

        for (Map.Entry<String, Boolean> entry : keywordWeights.entrySet()) {
            String kw = entry.getKey();
            int weight = entry.getValue() ? 3 : 1;
            totalWeight += weight;

            String escaped = Pattern.quote(kw.toLowerCase(Locale.ROOT));
            Pattern p = Pattern.compile("(?<![a-z0-9])" + escaped + "(?![a-z0-9])");
            if (p.matcher(lowerResume).find()) {
                matchedWeight += weight;
                matched.add(kw);
            } else {
                missing.add(kw);
            }
        }

        int keywordRate = totalWeight == 0 ? 50 : (int) Math.round((matchedWeight * 100.0) / totalWeight);
        boolean hasImpact = Pattern.compile("\\b\\d+%?|\\d+\\+?\\s*(users|ms|x|projects|months|years|cgpa)\\b", Pattern.CASE_INSENSITIVE)
                .matcher(resumeText).find();
        long actionVerbCount = ACTION_VERBS.stream()
                .filter(v -> Pattern.compile("\\b" + v + "\\b", Pattern.CASE_INSENSITIVE).matcher(lowerResume).find())
                .count();
        boolean hasActionVerbs = actionVerbCount >= 2;

        // Composite ATS score: 70% keyword alignment + 15% quantified impact + 10% action verbs + 5% ideal length
        int lengthPoints = (wordCount >= 120 && wordCount <= 900) ? 5 : (wordCount >= 40 ? 3 : 1);
        int atsScore = Math.min(100, (int) Math.round(keywordRate * 0.70)
                + (hasImpact ? 15 : 4)
                + (hasActionVerbs ? 10 : 3)
                + lengthPoints);

        List<String> suggestions = new ArrayList<>();
        if (!missing.isEmpty()) {
            suggestions.add("Add missing JD keywords naturally in your Skills or Project bullets: "
                    + String.join(", ", missing.stream().limit(5).toList()) + ".");
        }
        if (!hasImpact) {
            suggestions.add("Include measurable impact metrics (e.g., 'Reduced API latency by 35%' or 'Built 4 REST modules').");
        }
        if (!hasActionVerbs) {
            suggestions.add("Start bullet points with strong engineering verbs like Built, Designed, Optimized, or Deployed.");
        }
        if (wordCount < 120) {
            suggestions.add("Your resume/profile text is short (" + wordCount + " words). Upload a full PDF/DOCX resume or expand project descriptions.");
        }
        if (suggestions.isEmpty()) {
            suggestions.add("Excellent ATS alignment! Your resume covers the core stack, impact metrics, and action verbs.");
        }

        return new FeatureDtos.AtsAnalysisResponse(
                job.getId(),
                job.getTitle(),
                job.getCompany().getName(),
                resumeName,
                atsScore,
                keywordRate,
                wordCount,
                hasImpact,
                hasActionVerbs,
                matched,
                missing,
                suggestions
        );
    }

    private List<String> extractJdKeywords(Job job) {
        String combined = (job.getTitle() + " " + Optional.ofNullable(job.getRequirements()).orElse("")
                + " " + Optional.ofNullable(job.getDescription()).orElse("")).toLowerCase(Locale.ROOT);
        Matcher m = Pattern.compile("\\b[a-z][a-z0-9.+#/-]{3,20}\\b").matcher(combined);
        Map<String, Integer> freq = new LinkedHashMap<>();
        while (m.find()) {
            String w = m.group();
            if (STOP_WORDS.contains(w)) continue;
            freq.merge(w, 1, Integer::sum);
        }
        return freq.entrySet().stream()
                .filter(e -> e.getValue() >= 1)
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .map(Map.Entry::getKey)
                .limit(6)
                .toList();
    }

    private String buildSyntheticProfileText(StudentProfile student) {
        String skills = student.getSkills().stream().map(Skill::getName).reduce((a, b) -> a + ", " + b).orElse("");
        return String.join("\n",
                Optional.ofNullable(student.getHeadline()).orElse(""),
                Optional.ofNullable(student.getBio()).orElse(""),
                Optional.ofNullable(student.getDegree()).orElse(""),
                Optional.ofNullable(student.getUniversity()).orElse(""),
                "Skills: " + skills
        );
    }
}
