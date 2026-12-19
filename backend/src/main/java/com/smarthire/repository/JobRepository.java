package com.smarthire.repository;

import com.smarthire.entity.Job;
import com.smarthire.entity.enums.JobStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long>, JpaSpecificationExecutor<Job> {
    Page<Job> findByRecruiterProfileIdOrderByCreatedAtDesc(Long recruiterProfileId, Pageable pageable);
    List<Job> findByRecruiterProfileId(Long recruiterProfileId);
    long countByRecruiterProfileIdAndStatus(Long recruiterProfileId, JobStatus status);
    long countByCompanyIdAndStatus(Long companyId, JobStatus status);
    long countByStatus(JobStatus status);
    boolean existsByExternalJobKey(String externalJobKey);
    java.util.Optional<Job> findByExternalJobKey(String externalJobKey);
    List<Job> findTop6ByStatusOrderByCreatedAtDesc(JobStatus status);
    List<Job> findByStatusOrderByCreatedAtDesc(JobStatus status);

    @Query("SELECT DISTINCT j FROM Job j LEFT JOIN FETCH j.company LEFT JOIN FETCH j.jobSkills js LEFT JOIN FETCH js.skill WHERE j.id = :id")
    java.util.Optional<Job> findDetailedById(@Param("id") Long id);

    @Query("SELECT DISTINCT j FROM Job j " +
            "LEFT JOIN FETCH j.company " +
            "LEFT JOIN FETCH j.recruiterProfile rp " +
            "LEFT JOIN FETCH rp.user " +
            "LEFT JOIN FETCH j.jobSkills js " +
            "LEFT JOIN FETCH js.skill " +
            "WHERE j.status = :status ORDER BY j.createdAt DESC")
    List<Job> findDetailedByStatusOrderByCreatedAtDesc(@Param("status") JobStatus status);

    @Query("SELECT j.company.id, COUNT(j) FROM Job j WHERE j.status = :status GROUP BY j.company.id")
    List<Object[]> countGroupedByCompanyAndStatus(@Param("status") JobStatus status);
}
