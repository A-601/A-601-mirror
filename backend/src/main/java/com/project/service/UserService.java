package com.project.service;

import com.project.domain.user.User;
import com.project.dto.TutorialResponse;
import com.project.dto.user.EmailCodeVerificationRequest;
import com.project.dto.user.EmailVerificationRequest;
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

import java.security.SecureRandom;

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
        String purpose = "SIGNUP"; // Default purpose for now

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateException("이미 가입된 이메일입니다.");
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
        if (request.getCredential() == null || request.getCredential().isBlank()) {
            throw new IllegalArgumentException("credential은 필수입니다.");
        }

        // 1. Google ID Token 검증
        GooglePayload payload = googleIdTokenVerifier.verify(request.getCredential());

        // 2. 기존 회원 조회
        return userRepository.findByProviderAndProviderIdAndDeletedAtIsNull("GOOGLE", payload.getSub())
                .map(user -> createGoogleLoginResponse(user, false))
                // 3. 신규 회원 가입
                .orElseGet(() -> signupGoogleUser(payload));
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
            throw new DuplicateException("이미 사용 중인 아이디입니다.");
        }
    }

    public void checkNickname(String nickname) {
        if (userRepository.existsByNickname(nickname)) {
            throw new DuplicateException("이미 사용 중인 닉네임입니다.");
        }
    }

    private void checkDuplicates(UserSignupRequest request) {
        if (userRepository.existsByLoginId(request.getLoginId())) {
            throw new DuplicateException("이미 사용 중인 아이디입니다.");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateException("이미 가입된 이메일입니다.");
        }
        if (userRepository.existsByNickname(request.getNickname())) {
            throw new DuplicateException("이미 사용 중인 닉네임입니다.");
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
