package com.smarthire.repository;

import com.smarthire.entity.SavedJob;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.Set;

public interface SavedJobRepository extends JpaRepository<SavedJob, Long> {
    boolean existsByStudentProfileIdAndJobId(Long studentProfileId, Long jobId);
    Optional<SavedJob> findByStudentProfileIdAndJobId(Long studentProfileId, Long jobId);
    Page<SavedJob> findByStudentProfileIdOrderBySavedAtDesc(Long studentProfileId, Pageable pageable);
    long countByStudentProfileId(Long studentProfileId);
    void deleteByStudentProfileIdAndJobId(Long studentProfileId, Long jobId);

    @Query("SELECT s.job.id FROM SavedJob s WHERE s.studentProfile.id = :studentProfileId")
    Set<Long> findSavedJobIdsByStudentProfileId(@Param("studentProfileId") Long studentProfileId);
}
