package com.smarthire.repository;

import com.smarthire.entity.ReportedContent;
import com.smarthire.entity.enums.ReportStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReportedContentRepository extends JpaRepository<ReportedContent, Long> {
    Page<ReportedContent> findByStatusOrderByCreatedAtDesc(ReportStatus status, Pageable pageable);
    Page<ReportedContent> findAllByOrderByCreatedAtDesc(Pageable pageable);
    long countByStatus(ReportStatus status);
}
