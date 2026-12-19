package com.smarthire.service;

import com.smarthire.entity.Skill;
import com.smarthire.repository.SkillRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class SkillService {

    private final SkillRepository skillRepository;

    @Transactional
    public Set<Skill> resolveSkills(List<String> rawNames) {
        if (rawNames == null || rawNames.isEmpty()) {
            return new LinkedHashSet<>();
        }
        Set<Skill> resolved = new LinkedHashSet<>();
        for (String raw : rawNames) {
            if (raw == null) continue;
            String clean = raw.trim();
            if (clean.isEmpty() || clean.length() > 80) continue;
            Skill skill = skillRepository.findByNameIgnoreCase(clean)
                    .orElseGet(() -> skillRepository.save(Skill.builder()
                            .name(clean)
                            .category("General")
                            .build()));
            resolved.add(skill);
        }
        return resolved;
    }

    @Transactional
    public Skill resolveSingleSkill(String rawName) {
        String clean = rawName.trim();
        return skillRepository.findByNameIgnoreCase(clean)
                .orElseGet(() -> skillRepository.save(Skill.builder()
                        .name(clean)
                        .category("General")
                        .build()));
    }

    @Transactional(readOnly = true)
    public List<String> searchSkills(String query) {
        if (query == null || query.isBlank()) {
            return skillRepository.findAll().stream()
                    .map(Skill::getName)
                    .sorted(String.CASE_INSENSITIVE_ORDER)
                    .limit(50)
                    .toList();
        }
        return skillRepository.findByNameContainingIgnoreCaseOrderByNameAsc(query.trim())
                .stream()
                .map(Skill::getName)
                .limit(30)
                .toList();
    }
}
