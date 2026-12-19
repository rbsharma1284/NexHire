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
