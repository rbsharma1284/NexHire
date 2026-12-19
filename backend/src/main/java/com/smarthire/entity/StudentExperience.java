package com.smarthire.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "student_experiences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(of = "id")
public class StudentExperience {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_profile_id", nullable = false)
    private StudentProfile studentProfile;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(name = "company_name", nullable = false, length = 160)
    private String companyName;

    @Column(length = 120)
    private String location;

    @Column(name = "start_date", length = 20)
    private String startDate;

    @Column(name = "end_date", length = 20)
    private String endDate;

    @Builder.Default
    @Column(name = "currently_working", nullable = false)
    private Boolean currentlyWorking = false;

    @Column(columnDefinition = "TEXT")
    private String description;
}
