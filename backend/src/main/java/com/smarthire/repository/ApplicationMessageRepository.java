package com.smarthire.repository;

import com.smarthire.entity.ApplicationMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ApplicationMessageRepository extends JpaRepository<ApplicationMessage, Long> {
    List<ApplicationMessage> findByApplicationIdOrderByCreatedAtAsc(Long applicationId);
    long countByApplicationId(Long applicationId);
}
