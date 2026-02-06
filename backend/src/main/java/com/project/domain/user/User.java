package com.project.domain.user;

import com.project.domain.common.BaseEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@Table(name = "users")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(unique = true, length = 30)
    private String loginId;

    @Column(length = 255)
    private String password;

    @Column(nullable = false, unique = true, length = 50)
    private String nickname;

    @Column(length = 20)
    private String provider; // LOCAL, GOOGLE ...

    @Column(length = 255)
    private String providerId;

    // FK 종속성 제거 -> ID만 저장
    @Column(name = "profile_img_id")
    private Integer profileImgId;

    private Boolean isTutorialViewed;

    private LocalDateTime deletedAt;

    @Builder
    public User(String email, String loginId, String password, String nickname, String provider, String providerId,
            Integer profileImgId) {
        this.email = email;
        this.loginId = loginId;
        this.password = password;
        this.nickname = nickname;
        this.provider = provider;
        this.providerId = providerId;
        this.profileImgId = profileImgId;
        this.isTutorialViewed = false;
    }

    public void updatePassword(String password) {
        this.password = password;
    }

    public void updateNickname(String nickname) {
        this.nickname = nickname;
    }

    public void updateProfileImage(Integer profileImgId) {
        this.profileImgId = profileImgId;
    }

    public void withdraw() {
        if (this.deletedAt == null) {
            this.deletedAt = LocalDateTime.now();
        }
    }

    public void recover() {
        this.deletedAt = null;
    }

    public void markTutorialViewed() {
        this.isTutorialViewed = true;
    }

}
