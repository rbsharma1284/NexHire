package com.smarthire.repository;

import com.smarthire.entity.RecruiterProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface RecruiterProfileRepository extends JpaRepository<RecruiterProfile, Long> {
    Optional<RecruiterProfile> findByUserId(Long userId);

    @Query("SELECT rp FROM RecruiterProfile rp LEFT JOIN FETCH rp.company LEFT JOIN FETCH rp.user WHERE rp.user.id = :userId")
    Optional<RecruiterProfile> findDetailedByUserId(@Param("userId") Long userId);
}
