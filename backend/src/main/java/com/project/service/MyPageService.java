package com.project.service;

import com.project.domain.user.User;
import com.project.domain.user.UserStats;
import com.project.dto.mypage.GetMyInfoResponse;
import com.project.common.exception.DuplicateException;
import com.project.common.auth.JwtProvider;
import com.project.repository.RedisAuthRepository;
import com.project.repository.UserRepository;
import com.project.repository.UserStatsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MyPageService {

    private final UserRepository userRepository;
    private final UserStatsRepository userStatsRepository;
    private final PasswordEncoder passwordEncoder;
    private final RedisAuthRepository redisAuthRepository;
    private final JwtProvider jwtProvider;

    public GetMyInfoResponse getMyInfo(Long userId) {
        // 1. 유저 기본 정보 조회
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        // 2. 유저 통계 정보 조회 (없으면 기본값 0으로 처리된 객체 생성 혹은 예외 처리)
        // 회원가입 시 UserStats를 항상 생성하도록 보장하고 있으므로, 없으면 예외를 던지는 것이 맞음.
        // 다만 방어적으로 없을 경우 빈 통계(0)를 반환하도록 처리할 수도 있음.
        UserStats stats = userStatsRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자 통계 정보를 찾을 수 없습니다."));

        // 3. 프로필 이미지 ID 매핑 (URL 변환 로직 제거)
        Integer profileImgId = user.getProfileImgId();

        return GetMyInfoResponse.builder()
                .profile_image_id(profileImgId)
                .nickname(user.getNickname())
                .total_games(stats.getHumanWinCount() + stats.getAlienWinCount()) // [Modified] Total Game -> Total Wins
                                                                                  // (Sum of wins)
                .wins_human(stats.getHumanWinCount())
                .wins_alien(stats.getAlienWinCount())
                .build();
    }

    @Transactional
    public void updateProfileImage(Long userId, Integer profileImgId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        user.updateProfileImage(profileImgId);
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

    @Transactional
    public void changePassword(Long userId, String newPassword) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        user.updatePassword(passwordEncoder.encode(newPassword));
    }

    @Transactional
    public void withdraw(Long userId, String accessToken) {
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        user.withdraw();

        // Logout logic
        redisAuthRepository.deleteRefreshToken(String.valueOf(userId));

        long remainingTime = jwtProvider.getRemainingTime(accessToken);
        if (remainingTime > 0) {
            redisAuthRepository.saveBlacklist(accessToken, remainingTime);
        }
    }
}
