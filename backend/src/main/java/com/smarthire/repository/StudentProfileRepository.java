package com.smarthire.repository;

import com.smarthire.entity.StudentProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, Long> {
    Optional<StudentProfile> findByUserId(Long userId);

    @Query("SELECT DISTINCT sp FROM StudentProfile sp LEFT JOIN FETCH sp.skills LEFT JOIN FETCH sp.user WHERE sp.user.id = :userId")
    Optional<StudentProfile> findDetailedByUserId(@Param("userId") Long userId);
}
