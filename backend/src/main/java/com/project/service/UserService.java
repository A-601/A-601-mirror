package com.project.service;

import com.project.domain.user.User;
import com.project.dto.TutorialResponse;
import com.project.dto.user.EmailCodeVerificationRequest;
import com.project.dto.user.EmailVerificationRequest;
import com.project.dto.user.FindLoginIdRequest;
import com.project.dto.user.LoginRequest;
import com.project.dto.user.ReissueRequest;
import com.project.dto.user.ReissueResponse;
import com.project.dto.user.TokenResponse;
import com.project.dto.user.UserSignupRequest;
import com.project.repository.RedisAuthRepository;
import com.project.repository.UserRepository;
import com.project.repository.UserStatsRepository;
import com.project.common.auth.JwtProvider;
import com.project.common.auth.GoogleIdTokenVerifier;
import com.project.common.auth.GooglePayload;
import com.project.domain.user.UserStats;
import com.project.dto.user.GoogleLoginRequest;
import com.project.dto.user.GoogleLoginResponse;
import com.project.common.exception.DuplicateException;
import org.springframework.dao.DataIntegrityViolationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.dto.user.PasswordResetRequest;
import com.project.common.exception.TooManyRequestException;
import java.security.SecureRandom;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final UserPersistenceService userPersistenceService;
    private final UserStatsRepository userStatsRepository;
    private final RedisAuthRepository redisAuthRepository; // 명세의 Repository 역할(Redis)
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final GoogleIdTokenVerifier googleIdTokenVerifier;
    private final org.springframework.mail.javamail.JavaMailSender mailSender;

    /**
     * 인증 코드 발송
     * API Spec: UserService.sendVerificationCode
     */
    @Transactional
    public void sendVerificationCode(EmailVerificationRequest request) {
        String email = request.getEmail();
        String purpose = request.getPurpose();

        if ("SIGNUP".equals(purpose)) {
            if (userRepository.existsByEmail(email)) {
                throw new DuplicateException("이미 가입된 이메일입니다.");
            }
        } else if ("FIND_ID".equals(purpose)) {
            if (!userRepository.existsByEmail(email)) {
                throw new IllegalArgumentException("가입되지 않은 이메일입니다.");
            }
        }

        if (redisAuthRepository.hasCooldown(email, purpose)) {
            throw new IllegalStateException("인증 메일은 1분에 한 번만 요청할 수 있습니다.");
        }

        String code = generateVerificationCode();

        // Repository call matching spec name
        redisAuthRepository.sendVerificationCode(email, code, purpose);

        sendEmail(email, code);
        log.info(">>>> [Email Verification] Code sent to Email: {} <<<<", maskEmail(email));
    }

    private void sendEmail(String toEmail, String code) {
        try {
            jakarta.mail.internet.MimeMessage message = mailSender.createMimeMessage();
            org.springframework.mail.javamail.MimeMessageHelper helper = new org.springframework.mail.javamail.MimeMessageHelper(
                    message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("[Project] A601 이메일 인증 코드입니다.");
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

        // UserStats 생성 (0으로 초기화)
        // 로컬 회원가입 시에도 소셜 로그인과 동일하게 통계 정보 생성 보장
        UserStats stats = UserStats.builder()
                .userId(savedUser.getId())
                .build();
        userStatsRepository.save(stats);

        // 인증 상태 삭제
        redisAuthRepository.deleteVerifiedStatus(request.getEmail(), "SIGNUP");

        return savedUser.getId();
    }

    /**
     * 구글 로그인
     */
    @Transactional
    public GoogleLoginResponse googleLogin(GoogleLoginRequest request) {
        if (request.getCredentials() == null || request.getCredentials().isBlank()) {
            throw new IllegalArgumentException("credential은 필수입니다.");
        }

        // 1. Google ID Token 검증
        GooglePayload payload = googleIdTokenVerifier.verify(request.getCredentials());

        // 2. 기존 회원 조회
        return userRepository.findByProviderAndProviderId("GOOGLE", payload.getSub())
                .map(user -> handleGoogleLoginExistingUser(user))
                // 3. 신규 회원 가입
                .orElseGet(() -> signupGoogleUser(payload));
    }

    private GoogleLoginResponse handleGoogleLoginExistingUser(User user) {
        if (user.getDeletedAt() != null) {
            if (user.getDeletedAt().isBefore(java.time.LocalDateTime.now().minusDays(30))) {
                throw new IllegalArgumentException("가입되지 않은 이메일이거나 존재하지 않는 사용자입니다."); // 30일 경과 - 차단
            } else {
                user.recover(); // 30일 이내 - 복구
                log.info(">>>> [Google Login] User Recovered: UserId: {}, DeletedAt: {}", user.getId(),
                        user.getDeletedAt());
            }
        }
        return createGoogleLoginResponse(user, false);
    }

    private static final String GOOGLE_DEFAULT_NICK_PREFIX = "귀여운연구원";
    private static final int NICKNAME_MAX_RETRY = 30;

    private GoogleLoginResponse signupGoogleUser(GooglePayload payload) {
        // 이미 가입된 이메일인지방어 로직 (DataIntegrityViolationException이 닉네임 충돌인지 명확히 하기 위함)
        if (userRepository.existsByEmail(payload.getEmail())) {
            throw new DuplicateException("이미 가입된 이메일입니다.");
        }

        long start = userRepository.countByNicknameStartingWith(GOOGLE_DEFAULT_NICK_PREFIX) + 1;

        User savedUser = null;

        for (long i = 0; i < NICKNAME_MAX_RETRY; i++) {
            long number = start + i;
            String nickname = GOOGLE_DEFAULT_NICK_PREFIX + number;

            try {
                User user = User.builder()
                        .email(payload.getEmail())
                        .nickname(nickname)
                        .provider("GOOGLE")
                        .providerId(payload.getSub())
                        .profileImgId(1) // 기본 프로필
                        .build();

                // Save in separate transaction to avoid marking main transaction as
                // rollback-only on failure
                savedUser = userPersistenceService.saveNewUser(user);
                break;
            } catch (DataIntegrityViolationException e) {
                // nickname UNIQUE 충돌 가능성 (재시도)
                continue;
            }
        }

        if (savedUser == null) {
            throw new DuplicateException("기본 닉네임 생성에 실패했습니다. 잠시 후 다시 시도해주세요.");
        }

        // UserStats 생성 (0으로 초기화)
        UserStats stats = UserStats.builder()
                .userId(savedUser.getId())
                .build();
        userStatsRepository.save(stats);

        return createGoogleLoginResponse(savedUser, true);
    }

    // --- Login / Logout / Reissue ---

    private GoogleLoginResponse createGoogleLoginResponse(User user, boolean isNewMember) {
        String accessToken = jwtProvider.createAccessToken(user.getId(), "USER");
        String refreshToken = jwtProvider.createRefreshToken(user.getId());

        long refreshTokenExpirationMillis = jwtProvider.getRefreshTokenExpirationMillis();
        redisAuthRepository.saveRefreshToken(String.valueOf(user.getId()), refreshToken, refreshTokenExpirationMillis);

        GoogleLoginResponse.UserSummary userSummary = GoogleLoginResponse.UserSummary.builder()
                .id(user.getId())
                .email(user.getEmail())
                .nickname(user.getNickname())
                .provider(user.getProvider())
                .build();

        return GoogleLoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .isNewMember(isNewMember)
                .user(userSummary)
                .build();
    }

    @Transactional
    public TokenResponse login(LoginRequest request) {
        // 1. Check Login ID
        User user = userRepository.findByLoginId(request.getLoginId())
                .orElseThrow(() -> new IllegalArgumentException("아이디 또는 비밀번호가 일치하지 않습니다."));

        // 1-1. Check Deleted Status (Recovery Policy)
        if (user.getDeletedAt() != null) {
            if (user.getDeletedAt().isBefore(java.time.LocalDateTime.now().minusDays(30))) {
                throw new IllegalArgumentException("아이디 또는 비밀번호가 일치하지 않습니다."); // 30일 경과 - 차단
            } else {
                user.recover(); // 30일 이내 - 복구
                // userPersistenceService.save(user); // Transactional will handle save
                log.info(">>>> [Login] User Recovered: UserId: {}, DeletedAt: {}", user.getId(), user.getDeletedAt());
            }
        }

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
        redisAuthRepository.deleteRefreshToken(String.valueOf(userId));
    }

    @Transactional
    public void withdraw(Long userId, String accessToken) {
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        user.withdraw();
        // userRepository.save(user); // Transactional handles save

        // Logout logic
        redisAuthRepository.deleteRefreshToken(String.valueOf(userId));

        // Extract expiration from accessToken logic needed here or use default/passed
        // value?
        // Spec says: "Access Token: 블랙리스트 등록(남은 TTL만큼)"
        // Simple approach: Use jwtProvider to get remaining time
        long remainingTime = jwtProvider.getRemainingTime(accessToken);
        if (remainingTime > 0) {
            redisAuthRepository.saveBlacklist(accessToken, remainingTime);
        }

        log.info(">>>> [Withdraw] Success UserId: {}", userId);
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
            throw new DuplicateException("이미 사용 중인 아이디입니다.");
        }
    }

    public void checkNickname(String nickname) {
        userRepository.findByNickname(nickname)
                .ifPresent(user -> {
                    if (user.getNickname().equals(nickname)) {
                        throw new DuplicateException("이미 사용 중인 닉네임입니다.");
                    }
                });
    }

    private void checkDuplicates(UserSignupRequest request) {
        if (userRepository.existsByLoginId(request.getLoginId())) {
            throw new DuplicateException("이미 사용 중인 아이디입니다.");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateException("이미 가입된 이메일입니다.");
        }
        userRepository.findByNickname(request.getNickname())
                .ifPresent(user -> {
                    if (user.getNickname().equals(request.getNickname())) {
                        throw new DuplicateException("이미 사용 중인 닉네임입니다.");
                    }
                });
    }

    public boolean isEmailDuplicate(String email) {
        return userRepository.existsByEmail(email);
    }

    // --- Password Reset ---

    @Transactional
    public void passwordSendVerificationCode(PasswordResetRequest.SendOtp request) {
        String loginId = request.getLoginId().trim();
        String email = request.getEmail().trim().toLowerCase();

        // 1. 쿨다운 체크 (스팸 방지)
        if (redisAuthRepository.isPasswordResetCooldownActive(loginId, email)) {
            log.info("Password Reset OTP Cooldown Active: {} / {}", loginId, email);
            return; // 200 OK
        }

        // 2. 유저 존재 확인
        if (userRepository.findByLoginIdAndEmail(loginId, email).isEmpty()) {
            log.info("Password Reset User Not Found: {} / {}", loginId, email);
            return; // 200 OK (계정 노출 방지)
        }

        // 3. OTP 생성
        String otp = generateVerificationCode();
        // 실제로는 BCrypt 등으로 해싱해서 저장하는 것이 좋지만, 현재는 간단히 저장
        // 팀 컨벤션에 따라 평문 저장 or 해싱
        // 여기서는 예제라 평문 저장하고 비교한다고 가정하거나,
        // RedisAuthRepository가 해싱을 지원한다면 해싱해서 넘김.
        // *계획상 해시 저장*으로 되어 있으므로, 여기서 encode
        String otpHash = passwordEncoder.encode(otp); // 사용 중인 BCryptPasswordEncoder

        // 4. Redis 저장 (OTP, TryCount=0, Cooldown)
        redisAuthRepository.savePasswordResetOtp(loginId, email, otpHash, 300); // 5분
        redisAuthRepository.activatePasswordResetCooldown(loginId, email, 60); // 60초

        // 5. 이메일 발송
        sendPasswordResetEmail(email, otp);
    }

    @Transactional
    public PasswordResetRequest.VerifyResponse passwordVerificationCode(PasswordResetRequest.VerifyOtp request) {
        String loginId = request.getLoginId().trim();
        String email = request.getEmail().trim().toLowerCase();
        String code = request.getCode().trim();

        // 1. OTP 존재 확인 (만료/미발송)
        String storedOtpHash = redisAuthRepository.getPasswordResetOtpHash(loginId, email);
        if (storedOtpHash == null) {
            throw new IllegalArgumentException("인증번호가 만료되었거나 발송되지 않았습니다.");
        }

        // 2. 시도 횟수 증가 및 체크
        Long tryCount = redisAuthRepository.increasePasswordResetTryCount(loginId, email);
        if (tryCount != null && tryCount > 5) {
            // 차단: OTP 삭제
            redisAuthRepository.deletePasswordResetOtp(loginId, email);
            redisAuthRepository.deletePasswordResetTryCount(loginId, email);
            throw new TooManyRequestException("인증 시도 횟수를 초과했습니다. 다시 요청해주세요.");
        }

        // 3. 코드 검증
        if (!passwordEncoder.matches(code, storedOtpHash)) {
            throw new IllegalArgumentException("인증번호가 일치하지 않습니다.");
        }

        // 4. 성공 처리
        // OTP 관련 데이터 삭제
        redisAuthRepository.deletePasswordResetOtp(loginId, email);
        redisAuthRepository.deletePasswordResetTryCount(loginId, email);

        // Reset Token 발급
        String resetToken = UUID.randomUUID().toString();
        // 10분 유효, userId 저장해야 함
        User user = userRepository.findByLoginIdAndEmail(loginId, email)
                .orElseThrow(() -> new IllegalArgumentException("사용자 정보를 찾을 수 없습니다.")); // 혹시 그사이 삭제됐다면

        redisAuthRepository.savePasswordResetToken(resetToken, user.getId(), 600);

        return new PasswordResetRequest.VerifyResponse(resetToken);
    }

    @Transactional
    public void resetPassword(PasswordResetRequest.ResetPassword request) {
        String resetToken = request.getResetToken();
        String newPassword = request.getNewPassword();

        // 1. 토큰 검증 및 UserId 조회
        Long userId = redisAuthRepository.getUserIdByPasswordResetToken(resetToken);
        if (userId == null) {
            throw new IllegalArgumentException("유효하지 않거나 만료된 토큰입니다.");
        }

        // 2. 유저 조회
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자가 존재하지 않습니다."));

        // 3. 비밀번호 업데이트
        user.updatePassword(passwordEncoder.encode(newPassword));
        userRepository.save(user); // 확실하게 저장

        // 4. 토큰 삭제 (1회용 보장)
        redisAuthRepository.deletePasswordResetToken(resetToken);

        // 5. (선택) 전체 로그아웃 - Refresh Token 삭제
        redisAuthRepository.deleteRefreshToken(String.valueOf(userId));
    }

    private void sendPasswordResetEmail(String toEmail, String code) {
        try {
            jakarta.mail.internet.MimeMessage message = mailSender.createMimeMessage();
            org.springframework.mail.javamail.MimeMessageHelper helper = new org.springframework.mail.javamail.MimeMessageHelper(
                    message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("[Project] 비밀번호 재설정 인증번호입니다.");
            helper.setText("인증 번호: " + code + " (5분 내 입력)", false);

            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send password reset email", e);
            // 200 OK 응답을 위해 예외를 던지지 않거나,
            // 내부 로그만 남기고 조용히 처리.
            // 단, 메일 발송 실패는 시스템 문제이므로 알려주는 게 나을 수도 있지만,
            // 보안상 '성공'으로 위장하기도 함. 여기서는 로그만 남김.
        }
    }

    private String generateVerificationCode() {
        SecureRandom random = new SecureRandom();
        int code = 100000 + random.nextInt(900000);
        return String.valueOf(code);
    }

    // --- Find Login ID ---

    @Transactional(readOnly = true)
    public String findLoginId(FindLoginIdRequest request) {
        String email = request.getEmail();
        String code = request.getCode();

        // 인증 코드 검증
        if (!redisAuthRepository.verificationCode(email, code, "FIND_ID")) {
            throw new IllegalArgumentException("인증번호가 일치하지 않거나 만료되었습니다.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("해당 이메일로 가입된 계정을 찾을 수 없습니다."));
        return user.getLoginId();
    }

    private String maskEmail(String email) {
        if (email == null) {
            return null;
        }

        int atIndex = email.indexOf("@");
        if (atIndex <= 0) {
            // '@'가 없거나 맨 앞이면 유효한 이메일로 보기 어려움 -> 전체 마스킹
            return "***";
        }

        String local = email.substring(0, atIndex);
        String domain = email.substring(atIndex); // includes '@'

        // 앞 3글자만 남기고 나머지는 마스킹 (3글자 미만이면 가능한 만큼 남김)
        int keep = Math.min(3, local.length());
        return local.substring(0, keep) + "***" + domain;
    }

    @Transactional
    public TutorialResponse getTutorialStatus(User principalUser) {
        User user = userRepository.findById(principalUser.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (Boolean.TRUE.equals(user.getIsTutorialViewed())) {
            return TutorialResponse.builder()
                    .tutorialViewed(true)
                    .url(null)
                    .build();
        }

        user.markTutorialViewed();
        String videoUrl = "https://s3.media.com/mp4";
        return TutorialResponse.builder()
                .tutorialViewed(false)
                .url(videoUrl)
                .build();
    }
}
