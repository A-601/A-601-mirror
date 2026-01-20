package com.project.service;

import com.project.domain.user.User;
import com.project.domain.user.UserStats;
import com.project.dto.mypage.GetMyInfoResponse;
import com.project.common.exception.DuplicateException;
import com.project.repository.UserRepository;
import com.project.repository.UserStatsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MyPageService {

    private final UserRepository userRepository;
    private final UserStatsRepository userStatsRepository;

    public GetMyInfoResponse getMyInfo(Long userId) {
        // 1. 유저 기본 정보 조회
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        // 2. 유저 통계 정보 조회 (없으면 기본값 0으로 처리된 객체 생성 혹은 예외 처리)
        // 회원가입 시 UserStats를 항상 생성하도록 보장하고 있으므로, 없으면 예외를 던지는 것이 맞음.
        // 다만 방어적으로 없을 경우 빈 통계(0)를 반환하도록 처리할 수도 있음.
        UserStats stats = userStatsRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자 통계 정보를 찾을 수 없습니다."));

        // 3. 프로필 이미지 URL 매핑 (임시 로직)
        String imageUrl = getProfileImageUrl(user.getProfileImgId());

        return GetMyInfoResponse.builder()
                .image_url(imageUrl)
                .nickname(user.getNickname())
                .total_games(stats.getTotalGames())
                .wins_human(stats.getHumanWinCount())
                .wins_alien(stats.getAlienWinCount())
                .build();
    }

    private String getProfileImageUrl(Integer profileImgId) {
        if (profileImgId == null) {
            return "https://cdn.example.com/profile/default.png";
        }
        // TODO: 실제 S3 또는 CDN URL 매핑 로직으로 교체 필요
        return "https://cdn.example.com/profile/" + profileImgId + ".png";
    }

    @Transactional
    public void updateNickname(Long userId, String newNickname) {
        // 이미 사용 중인 닉네임인지 확인 (Case Sensitive)
        userRepository.findByNickname(newNickname)
                .ifPresent(user -> {
                    if (user.getNickname().equals(newNickname)) {
                        throw new DuplicateException("이미 사용 중인 닉네임입니다.");
                    }
                });

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        user.updateNickname(newNickname);
    }
}
