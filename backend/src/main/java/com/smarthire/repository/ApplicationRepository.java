package com.smarthire.repository;

import com.smarthire.entity.Application;
import com.smarthire.entity.enums.ApplicationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    boolean existsByJobIdAndStudentProfileId(Long jobId, Long studentProfileId);
    Optional<Application> findByJobIdAndStudentProfileId(Long jobId, Long studentProfileId);

    Page<Application> findByStudentProfileIdOrderByAppliedAtDesc(Long studentProfileId, Pageable pageable);
    List<Application> findTop5ByStudentProfileIdOrderByAppliedAtDesc(Long studentProfileId);
    long countByStudentProfileId(Long studentProfileId);
    long countByStudentProfileIdAndStatus(Long studentProfileId, ApplicationStatus status);

    @Query("SELECT a FROM Application a WHERE a.job.recruiterProfile.id = :recruiterId " +
            "AND (:jobId IS NULL OR a.job.id = :jobId) " +
            "AND (:status IS NULL OR a.status = :status) " +
            "AND (:search IS NULL OR LOWER(a.studentProfile.user.fullName) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "     OR LOWER(a.studentProfile.user.email) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "     OR LOWER(a.job.title) LIKE LOWER(CONCAT('%', :search, '%'))) " +
            "ORDER BY a.appliedAt DESC")
    Page<Application> searchRecruiterApplicants(
            @Param("recruiterId") Long recruiterId,
            @Param("jobId") Long jobId,
            @Param("status") ApplicationStatus status,
            @Param("search") String search,
            Pageable pageable);

    long countByJobRecruiterProfileId(Long recruiterId);
    long countByJobRecruiterProfileIdAndStatus(Long recruiterId, ApplicationStatus status);
    long countByJobId(Long jobId);
    long countByStatus(ApplicationStatus status);
    List<Application> findTop5ByJobRecruiterProfileIdOrderByAppliedAtDesc(Long recruiterId);

    @Query("SELECT a.job.id, COUNT(a) FROM Application a WHERE a.job.id IN :jobIds GROUP BY a.job.id")
    List<Object[]> countApplicantsGroupedByJobIds(@Param("jobIds") List<Long> jobIds);

    @Query("SELECT a.job.id FROM Application a WHERE a.studentProfile.id = :studentProfileId")
    java.util.Set<Long> findAppliedJobIdsByStudentProfileId(@Param("studentProfileId") Long studentProfileId);
}
