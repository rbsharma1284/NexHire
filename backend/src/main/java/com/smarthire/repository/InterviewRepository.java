package com.smarthire.repository;

import com.smarthire.entity.Interview;
import com.smarthire.entity.enums.InterviewStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface InterviewRepository extends JpaRepository<Interview, Long> {
    Page<Interview> findByApplicationStudentProfileIdOrderByScheduledDateAscStartTimeAsc(Long studentProfileId, Pageable pageable);
    List<Interview> findTop5ByApplicationStudentProfileIdAndScheduledDateGreaterThanEqualAndStatusInOrderByScheduledDateAscStartTimeAsc(
            Long studentProfileId, LocalDate fromDate, List<InterviewStatus> statuses);

    Page<Interview> findByApplicationJobRecruiterProfileIdOrderByScheduledDateAscStartTimeAsc(Long recruiterProfileId, Pageable pageable);
    long countByApplicationJobRecruiterProfileIdAndStatusIn(Long recruiterProfileId, List<InterviewStatus> statuses);
    long countByStatusIn(List<InterviewStatus> statuses);
}
