package com.project.service;

import com.project.domain.user.User;
import com.project.dto.user.EmailCodeVerificationRequest;
import com.project.dto.user.EmailVerificationRequest;
import com.project.dto.user.LoginRequest;
import com.project.dto.user.ReissueRequest;
import com.project.dto.user.ReissueResponse;
import com.project.dto.user.TokenResponse;
import com.project.dto.user.UserSignupRequest;
import com.project.repository.RedisAuthRepository;
import com.project.repository.UserRepository;
import com.project.common.auth.JwtProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final RedisAuthRepository redisAuthRepository; // 명세의 Repository 역할(Redis)
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final org.springframework.mail.javamail.JavaMailSender mailSender;

    /**
     * 인증 코드 발송
     * API Spec: UserService.sendVerificationCode
     */
    @Transactional
    public void sendVerificationCode(EmailVerificationRequest request) {
        String email = request.getEmail();
        String purpose = "SIGNUP"; // Default purpose for now

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("이미 가입된 이메일입니다.");
        }

        if (redisAuthRepository.hasCooldown(email, purpose)) {
            throw new IllegalStateException("인증 메일은 1분에 한 번만 요청할 수 있습니다.");
        }

        String code = generateVerificationCode();

        // Repository call matching spec name
        redisAuthRepository.sendVerificationCode(email, code, purpose);

        sendEmail(email, code);
        log.info(">>>> [Email Verification] Email: {}, Code: {} <<<<", email, code);
    }

    private void sendEmail(String toEmail, String code) {
        try {
            jakarta.mail.internet.MimeMessage message = mailSender.createMimeMessage();
            org.springframework.mail.javamail.MimeMessageHelper helper = new org.springframework.mail.javamail.MimeMessageHelper(
                    message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("[Project] 이메일 인증 코드입니다.");
            helper.setText("인증 코드: " + code, false); // true for HTML

            mailSender.send(message);
        } catch (jakarta.mail.MessagingException e) {
            log.error("Failed to send email", e);
            throw new RuntimeException("이메일 발송에 실패했습니다.");
        }
    }

    /**
     * 인증 코드 검증
     * API Spec: UserService.verificationCode
     */
    @Transactional
    public boolean verificationCode(EmailCodeVerificationRequest request) {
        // Repository call matching spec name
        return redisAuthRepository.verificationCode(request.getEmail(), request.getCode(), "SIGNUP");
    }

    /**
     * 회원 가입
     */
    @Transactional
    public Long signup(UserSignupRequest request) {
        checkDuplicates(request);

        // RedisAuthRepository 사용
        if (!redisAuthRepository.isVerified(request.getEmail(), "SIGNUP")) {
            throw new IllegalStateException("이메일 인증이 완료되지 않았습니다.");
        }

        String encodedPassword = passwordEncoder.encode(request.getPassword());
        User user = User.builder()
                .loginId(request.getLoginId())
                .password(encodedPassword)
                .email(request.getEmail())
                .nickname(request.getNickname())
                .provider("LOCAL")
                .build();

        User savedUser = userRepository.save(user);

        // 인증 상태 삭제
        redisAuthRepository.deleteVerifiedStatus(request.getEmail(), "SIGNUP");

        return savedUser.getId();
    }

    // --- Login / Logout / Reissue ---

    @Transactional
    public TokenResponse login(LoginRequest request) {
        // 1. Check Login ID
        User user = userRepository.findByLoginId(request.getLoginId())
                .orElseThrow(() -> new IllegalArgumentException("아이디 또는 비밀번호가 일치하지 않습니다."));

        // 2. Check Password
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("아이디 또는 비밀번호가 일치하지 않습니다.");
        }

        // 3. Create Tokens
        String accessToken = jwtProvider.createAccessToken(user.getId(), "USER");
        String refreshToken = jwtProvider.createRefreshToken(user.getId());

        // 4. Save Refresh Token in Redis
        long refreshTokenExpirationMillis = jwtProvider.getRefreshTokenExpirationMillis();
        redisAuthRepository.saveRefreshToken(String.valueOf(user.getId()), refreshToken, refreshTokenExpirationMillis);

        return TokenResponse.builder()
                .id(user.getId())
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .build();
    }

    @Transactional
    public void logout(String accessToken) {
        // 1. Verify Token (handled by Filter, but good to double check or extract
        // claims)
        // Extract userId and expiration
        Long userId = jwtProvider.getUserId(accessToken);
        long remainingTime = jwtProvider.getRemainingTime(accessToken);

        // 2. Blacklist Access Token
        if (remainingTime > 0) {
            redisAuthRepository.saveBlacklist(accessToken, remainingTime);
        }

        // 3. Delete Refresh Token
        redisAuthRepository.deleteRefreshToken(String.valueOf(userId));
    }

    @Transactional
    public ReissueResponse reissue(ReissueRequest request) {
        String refreshToken = request.getRefreshToken();

        // 1. Validate Refresh Token
        try {
            jwtProvider.validateToken(refreshToken);
        } catch (Exception e) {
            throw new IllegalArgumentException("유효하지 않거나 만료된 Refresh Token입니다.");
        }

        // 2. Get User ID
        Long userId = jwtProvider.getUserId(refreshToken);

        // 3. Check Redis
        String storedRefreshToken = redisAuthRepository.getRefreshToken(String.valueOf(userId));
        if (storedRefreshToken == null || !storedRefreshToken.equals(refreshToken)) {
            throw new IllegalArgumentException("토큰 정보가 일치하지 않습니다.");
        }

        // 4. Issue New Access Token
        String newAccessToken = jwtProvider.createAccessToken(userId, "USER");

        return new ReissueResponse(newAccessToken);
    }

    // --- Helper Methods ---

    public void checkLoginId(String loginId) {
        if (userRepository.existsByLoginId(loginId)) {
            throw new IllegalArgumentException("이미 사용 중인 아이디입니다.");
        }
    }

    public void checkNickname(String nickname) {
        if (userRepository.existsByNickname(nickname)) {
            throw new IllegalArgumentException("이미 사용 중인 닉네임입니다.");
        }
    }

    private void checkDuplicates(UserSignupRequest request) {
        if (userRepository.existsByLoginId(request.getLoginId())) {
            throw new IllegalArgumentException("이미 사용 중인 아이디입니다.");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("이미 가입된 이메일입니다.");
        }
        if (userRepository.existsByNickname(request.getNickname())) {
            throw new IllegalArgumentException("이미 사용 중인 닉네임입니다.");
        }
    }

    public boolean isEmailDuplicate(String email) {
        return userRepository.existsByEmail(email);
    }

    private String generateVerificationCode() {
        SecureRandom random = new SecureRandom();
        int code = 100000 + random.nextInt(900000);
        return String.valueOf(code);
    }
}
