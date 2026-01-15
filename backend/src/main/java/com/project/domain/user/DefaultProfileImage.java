package com.project.domain.user;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@Table(name = "default_profile_images")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DefaultProfileImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(length = 50)
    private String name;

    @Column(nullable = false, length = 255)
    private String imageUrl;

    private Boolean isActive;
}
