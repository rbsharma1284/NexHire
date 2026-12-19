package com.smarthire.service;

import com.smarthire.entity.Job;
import com.smarthire.entity.JobSkill;
import com.smarthire.entity.Skill;
import com.smarthire.entity.StudentProfile;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class JobMatchService {

    public record MatchBreakdown(
            int matchPercentage,
            List<String> matchedSkills,
            List<String> missingSkills
    ) {}

    public record EligibilityResult(
            boolean eligible,
            String reason
    ) {}

    public EligibilityResult computeEligibility(Job job, StudentProfile student) {
        if (job == null) {
            return new EligibilityResult(true, null);
        }
        if (student == null) {
            if (job.getMinCgpa() != null || job.getEligibleGradYear() != null) {
                StringBuilder req = new StringBuilder("Eligibility: ");
                if (job.getMinCgpa() != null) req.append("Min ").append(job.getMinCgpa()).append(" CGPA");
                if (job.getEligibleGradYear() != null) {
                    if (job.getMinCgpa() != null) req.append(" • ");
                    req.append("Batch ").append(job.getEligibleGradYear());
                }
                return new EligibilityResult(true, req.toString());
            }
            return new EligibilityResult(true, null);
        }

        List<String> failures = new ArrayList<>();
        if (job.getMinCgpa() != null) {
            if (student.getCgpa() == null) {
                failures.add("Requires " + job.getMinCgpa() + "+ CGPA (add CGPA in profile)");
            } else if (student.getCgpa().compareTo(job.getMinCgpa()) < 0) {
                failures.add("Requires " + job.getMinCgpa() + "+ CGPA (yours: " + student.getCgpa() + ")");
            }
        }
        if (job.getEligibleGradYear() != null) {
            if (student.getGraduationYear() == null) {
                failures.add("Batch " + job.getEligibleGradYear() + " preferred (add grad year)");
            } else if (!student.getGraduationYear().equals(job.getEligibleGradYear())) {
                failures.add("Batch " + job.getEligibleGradYear() + " required (yours: " + student.getGraduationYear() + ")");
            }
        }

        if (failures.isEmpty()) {
            if (job.getMinCgpa() != null || job.getEligibleGradYear() != null) {
                return new EligibilityResult(true, "Meets campus criteria");
            }
            return new EligibilityResult(true, null);
        }
        return new EligibilityResult(false, String.join(" • ", failures));
    }

    public MatchBreakdown computeMatch(StudentProfile student, Job job) {
        if (student == null || job == null || job.getJobSkills() == null || job.getJobSkills().isEmpty()) {
            return new MatchBreakdown(0, List.of(), List.of());
        }

        Set<String> candidateSkills = student.getSkills().stream()
                .map(Skill::getName)
                .map(name -> name.trim().toLowerCase(Locale.ROOT))
                .collect(Collectors.toSet());

        List<String> matched = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        int totalWeight = 0;
        int matchedWeight = 0;

        for (JobSkill js : job.getJobSkills()) {
            String skillName = js.getSkill().getName();
            int weight = Boolean.TRUE.equals(js.getRequired()) ? 2 : 1;
            totalWeight += weight;

            if (candidateSkills.contains(skillName.trim().toLowerCase(Locale.ROOT))) {
                matchedWeight += weight;
                matched.add(skillName);
            } else {
                missing.add(skillName);
            }
        }

        int percentage = totalWeight == 0 ? 0 : (int) Math.round((matchedWeight * 100.0) / totalWeight);
        return new MatchBreakdown(percentage, matched, missing);
    }
}
