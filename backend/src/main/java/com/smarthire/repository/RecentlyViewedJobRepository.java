package com.smarthire.repository;

import com.smarthire.entity.RecentlyViewedJob;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RecentlyViewedJobRepository extends JpaRepository<RecentlyViewedJob, Long> {
    Optional<RecentlyViewedJob> findByStudentProfileIdAndJobId(Long studentProfileId, Long jobId);
    List<RecentlyViewedJob> findTop8ByStudentProfileIdOrderByViewedAtDesc(Long studentProfileId);
}
