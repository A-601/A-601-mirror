package com.project.controller;

import com.project.common.ApiResponse;
import com.project.dto.user.EmailCheckRequest;
import com.project.dto.user.EmailCheckResponse;
import com.project.dto.user.EmailCodeVerificationRequest;
import com.project.dto.user.EmailVerificationRequest;
import com.project.dto.user.IdCheckRequest;
import com.project.dto.user.IdCheckResponse;
import com.project.dto.user.NicknameCheckRequest;
import com.project.dto.user.NicknameCheckResponse;
import com.project.dto.user.UserSignupRequest;
import com.project.dto.user.UserSignupResponse;
import com.project.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "User", description = "회원 관련 API")
public class UserController {

    private final UserService userService;

    @PostMapping("/signup/check-id")
    @Operation(summary = "아이디 중복 확인", description = "아이디 사용 가능 여부를 확인합니다.")
    public ApiResponse<IdCheckResponse> checkId(@RequestBody @Valid IdCheckRequest request) {
        try {
            userService.checkLoginId(request.getLoginId());
            return ApiResponse.onSuccess(new IdCheckResponse(true));
        } catch (IllegalArgumentException e) {
            return ApiResponse.onFailure(409, "이미 사용 중인 아이디입니다.");
        }
    }

    @PostMapping("/signup/email/verification-code")
    @Operation(summary = "이메일 인증 코드 발송", description = "이메일로 인증 코드를 발송합니다.")
    public ApiResponse<Void> sendVerificationCode(@RequestBody @Valid EmailVerificationRequest request) {
        userService.sendVerificationCode(request);
        return ApiResponse.onSuccess();
    }

    @PostMapping("/signup/email/check")
    @Operation(summary = "이메일 중복 확인", description = "이메일 중복 여부를 확인합니다.")
    public ApiResponse<EmailCheckResponse> checkEmailDuplicate(@RequestBody @Valid EmailCheckRequest request) {
        if (userService.isEmailDuplicate(request.getEmail())) {
            return ApiResponse.onFailure(409, "이미 사용 중인 이메일입니다.");
        }
        return ApiResponse.onSuccess(new EmailCheckResponse(true));
    }

    @PostMapping("/signup/email/verification-code/verify")
    @Operation(summary = "이메일 인증 코드 검증", description = "이메일로 발송된 인증 코드를 검증합니다.")
    public ApiResponse<Void> verifyCode(@RequestBody @Valid EmailCodeVerificationRequest request) {
        boolean isVerified = userService.verificationCode(request);
        if (isVerified) {
            return ApiResponse.onSuccess();
        } else {
            return ApiResponse.onFailure(400, "인증 코드가 일치하지 않습니다.");
        }
    }

    // 마이페이지 내 닉네임 변경에서도 서용될 예정이기 때문에
    // api 경로를 signup 내에 포함시키지 않음
    @PostMapping("/check-nickname")
    @Operation(summary = "닉네임 중복 확인", description = "닉네임 사용 가능 여부를 확인합니다.")
    public ApiResponse<NicknameCheckResponse> checkNickname(@RequestBody @Valid NicknameCheckRequest request) {
        try {
            userService.checkNickname(request.getNickname());
            return ApiResponse.onSuccess(new NicknameCheckResponse(true));
        } catch (IllegalArgumentException e) {
            return ApiResponse.onFailure(409, "이미 사용 중인 닉네임입니다.");
        }
    }

    @PostMapping("/signup")
    @Operation(summary = "회원가입", description = "회원가입을 요청합니다.")
    public ApiResponse<UserSignupResponse> signup(@RequestBody @Valid UserSignupRequest request) {
        Long userId = userService.signup(request);
        UserSignupResponse response = UserSignupResponse.builder()
                .userId(userId)
                .loginId(request.getLoginId())
                .nickname(request.getNickname())
                .build();
        return ApiResponse.onSuccess(response);
    }
}
