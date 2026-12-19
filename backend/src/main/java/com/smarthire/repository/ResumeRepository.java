package com.smarthire.repository;

import com.smarthire.entity.Resume;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResumeRepository extends JpaRepository<Resume, Long> {
    List<Resume> findByStudentProfileIdOrderByUploadedAtDesc(Long studentProfileId);
    Optional<Resume> findByIdAndStudentProfileId(Long id, Long studentProfileId);
    Optional<Resume> findFirstByStudentProfileIdAndIsDefaultTrue(Long studentProfileId);
    long countByStudentProfileId(Long studentProfileId);
}
