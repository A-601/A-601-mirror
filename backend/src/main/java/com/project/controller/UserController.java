package com.project.controller;

import com.project.common.ApiResponse;
import com.project.common.auth.CustomUserDetails;
import com.project.dto.TutorialResponse;
import com.project.dto.user.EmailCheckRequest;
import com.project.dto.user.EmailCheckResponse;
import com.project.dto.user.EmailCodeVerificationRequest;
import com.project.dto.user.EmailVerificationRequest;
import com.project.dto.user.IdCheckRequest;
import com.project.dto.user.IdCheckResponse;
import com.project.dto.user.GoogleLoginRequest;
import com.project.dto.user.GoogleLoginResponse;
import com.project.dto.user.LoginRequest;
import com.project.dto.user.LogoutResponse;
import com.project.dto.user.NicknameCheckRequest;
import com.project.dto.user.NicknameCheckResponse;
import com.project.dto.user.FindLoginIdRequest;
import com.project.dto.user.NicknameCheckResponse;
import com.project.dto.user.FindLoginIdRequest;
import com.project.dto.user.FindLoginIdResponse;
import com.project.dto.user.PasswordResetRequest;
import com.project.dto.user.ReissueRequest;
import com.project.dto.user.ReissueResponse;
import com.project.dto.user.TokenResponse;
import com.project.dto.user.UserSignupRequest;
import com.project.dto.user.UserSignupResponse;
import com.project.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "User", description = "회원 관련 API")
public class UserController {

    private final UserService userService;

    @PostMapping("/signup/check-id")
    @Operation(summary = "아이디 중복 확인", description = "아이디 사용 가능 여부를 확인합니다.")
    public ResponseEntity<ApiResponse<IdCheckResponse>> checkId(@RequestBody @Valid IdCheckRequest request) {
        try {
            userService.checkLoginId(request.getLoginId());
            return ResponseEntity.ok(ApiResponse.onSuccess(new IdCheckResponse(true)));
        } catch (IllegalArgumentException e) {
            // GlobalExceptionHandler에서 409 처리 가능하지만, 명시적으로 여기서 처리할 경우:
            return ResponseEntity.status(409).body(ApiResponse.onFailure(409, "이미 사용 중인 아이디입니다."));
        }
    }

    @PostMapping("/signup/email/verification-code")
    @Operation(summary = "이메일 인증 코드 발송", description = "이메일로 인증 코드를 발송합니다.")
    public ResponseEntity<ApiResponse<Void>> sendVerificationCode(
            @RequestBody @Valid EmailVerificationRequest request) {
        userService.sendVerificationCode(request);
        return ResponseEntity.ok(ApiResponse.onSuccess());
    }

    @PostMapping("/signup/email/check")
    @Operation(summary = "이메일 중복 확인", description = "이메일 중복 여부를 확인합니다.")
    public ResponseEntity<ApiResponse<EmailCheckResponse>> checkEmailDuplicate(
            @RequestBody @Valid EmailCheckRequest request) {
        if (userService.isEmailDuplicate(request.getEmail())) {
            return ResponseEntity.status(409).body(ApiResponse.onFailure(409, "이미 사용 중인 이메일입니다."));
        }
        return ResponseEntity.ok(ApiResponse.onSuccess(new EmailCheckResponse(true)));
    }

    @PostMapping("/signup/email/verification-code/verify")
    @Operation(summary = "이메일 인증 코드 검증", description = "이메일로 발송된 인증 코드를 검증합니다.")
    public ResponseEntity<ApiResponse<Void>> verifyCode(@RequestBody @Valid EmailCodeVerificationRequest request) {
        boolean isVerified = userService.verificationCode(request);
        if (isVerified) {
            return ResponseEntity.ok(ApiResponse.onSuccess());
        } else {
            return ResponseEntity.status(400).body(ApiResponse.onFailure(400, "인증 코드가 일치하지 않습니다."));
        }
    }

    // 마이페이지 내 닉네임 변경에서도 사용될 예정이기 때문에
    // api 경로를 signup 내에 포함시키지 않음
    @PostMapping("/check-nickname")
    @Operation(summary = "닉네임 중복 확인", description = "닉네임 사용 가능 여부를 확인합니다.")
    public ResponseEntity<ApiResponse<NicknameCheckResponse>> checkNickname(
            @RequestBody @Valid NicknameCheckRequest request) {
        try {
            userService.checkNickname(request.getNickname());
            return ResponseEntity.ok(ApiResponse.onSuccess(new NicknameCheckResponse(true)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(409).body(ApiResponse.onFailure(409, "이미 사용 중인 닉네임입니다."));
        }
    }

    @PostMapping("/signup")
    @Operation(summary = "회원가입", description = "회원가입을 요청합니다.")
    public ResponseEntity<ApiResponse<UserSignupResponse>> signup(@RequestBody @Valid UserSignupRequest request) {
        Long userId = userService.signup(request);
        UserSignupResponse response = UserSignupResponse.builder()
                .userId(userId)
                .loginId(request.getLoginId())
                .nickname(request.getNickname())
                .build();
        // 201 Created
        return ResponseEntity.status(201).body(ApiResponse.onSuccess(response));
    }

    // --- Login / Logout / Reissue ---

    @PostMapping("/login")
    @Operation(summary = "로그인", description = "아이디와 비밀번호로 로그인을 요청합니다.")
    public ResponseEntity<ApiResponse<TokenResponse>> login(
            @RequestBody @Valid LoginRequest request) {
        TokenResponse response = userService.login(request);
        return ResponseEntity.ok(ApiResponse.onSuccess(response, "로그인이 완료되었습니다."));
    }

    @PostMapping("/oauth/google")
    @Operation(summary = "구글 로그인", description = "구글 ID Token으로 로그인/회원가입을 진행합니다.")
    public ResponseEntity<ApiResponse<GoogleLoginResponse>> googleLogin(
            @RequestBody @Valid GoogleLoginRequest request) {
        GoogleLoginResponse response = userService.googleLogin(request);
        return ResponseEntity.ok(ApiResponse.onSuccess(response, "구글 로그인이 완료되었습니다."));
    }

    @PostMapping("/logout")
    @Operation(summary = "로그아웃", description = "로그아웃을 요청합니다.")
    public ResponseEntity<ApiResponse<LogoutResponse>> logout(
            @RequestHeader("Authorization") String bearerToken) {
        if (bearerToken != null && bearerToken.startsWith("Bearer ")) {
            String accessToken = bearerToken.substring(7);
            userService.logout(accessToken);
        }
        // 명세에 따라 logoutAt을 반환해야 함.
        return ResponseEntity
                .ok(ApiResponse.onSuccess(new LogoutResponse(java.time.LocalDateTime.now()), "로그아웃에 성공하였습니다."));
    }

    @PostMapping("/token/refresh")
    @Operation(summary = "토큰 재발급", description = "Refresh Token으로 Access Token 재발급을 요청합니다.")
    public ResponseEntity<ApiResponse<ReissueResponse>> reissue(
            @RequestBody @Valid ReissueRequest request) {
        ReissueResponse response = userService.reissue(request);
        return ResponseEntity.ok(ApiResponse.onSuccess(response, "Access Token이 재발급되었습니다."));
    }

    @PostMapping("/findLoginId")
    @Operation(summary = "아이디 찾기", description = "이메일을 입력받아 가입된 아이디를 반환합니다.")
    public ResponseEntity<ApiResponse<FindLoginIdResponse>> findLoginId(
            @RequestBody @Valid FindLoginIdRequest request) {
        String loginId = userService.findLoginId(request.getEmail());
        return ResponseEntity.ok(ApiResponse.onSuccess(new FindLoginIdResponse(loginId)));
    }

    // --- Password Reset ---

    @PostMapping("/password/verification-code")
    @Operation(summary = "비밀번호 재설정 인증코드 발송", description = "아이디와 이메일을 받아 인증코드를 발송합니다.")
    public ResponseEntity<ApiResponse<Void>> sendPasswordResetCode(
            @RequestBody @Valid PasswordResetRequest.SendOtp request) {
        userService.passwordSendVerificationCode(request);
        return ResponseEntity.ok(ApiResponse.onSuccess());
    }

    @PostMapping("/password/verification-code/verify")
    @Operation(summary = "비밀번호 재설정 인증코드 검증", description = "인증코드를 검증하고 재설정 토큰을 발급받습니다.")
    public ResponseEntity<ApiResponse<PasswordResetRequest.VerifyResponse>> verifyPasswordResetCode(
            @RequestBody @Valid PasswordResetRequest.VerifyOtp request) {
        PasswordResetRequest.VerifyResponse response = userService.passwordVerificationCode(request);
        return ResponseEntity.ok(ApiResponse.onSuccess(response));
    }

    @PatchMapping("/password/reset")
    @Operation(summary = "비밀번호 재설정", description = "재설정 토큰을 사용하여 비밀번호를 변경합니다.")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @RequestBody @Valid PasswordResetRequest.ResetPassword request) {
        userService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.onSuccess());

    @Operation(summary = "최초 로그인 튜토리얼 확인", description = "유저의 튜토리얼 시청 여부와 영상을 반환합니다.")
    @GetMapping("/tutorial")
    public ResponseEntity<TutorialResponse> getTutorialStatus(@AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null) {
            // Should be handled by security filter usually, but just in case
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(userService.getTutorialStatus(userDetails.getUser()));
    }
}
