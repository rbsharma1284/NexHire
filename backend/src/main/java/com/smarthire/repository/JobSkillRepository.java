package com.smarthire.repository;

import com.smarthire.entity.JobSkill;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobSkillRepository extends JpaRepository<JobSkill, Long> {
    void deleteByJobId(Long jobId);
}
