package com.project.controller;

import com.project.common.ApiResponse;
import com.project.common.auth.CustomUserDetails;
import com.project.dto.mypage.GetMyInfoResponse;
import com.project.dto.mypage.NicknameUpdateRequest;
import com.project.dto.mypage.ProfileImageUpdateRequest;
import com.project.dto.mypage.ChangePasswordRequest;
import com.project.service.MyPageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

@Slf4j
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "MyPage", description = "마이페이지 관련 API")
public class MyPageController {

    private final MyPageService myPageService;

    @GetMapping("/me")
    @Operation(summary = "내 정보 조회", description = "현재 로그인한 사용자의 프로필 및 전적 정보를 조회합니다.")
    public ResponseEntity<ApiResponse<GetMyInfoResponse>> getMyInfo(
            @AuthenticationPrincipal CustomUserDetails userDetails) {

        // Security Filter에서 걸러지겠지만, 명시적으로 방어
        if (userDetails == null) {
            log.warn(">>>> [Get My Info] Unauthorized request (userDetails is null)");
            return ResponseEntity.status(401).build();
        }

        log.info(">>>> [Get My Info] Request UserId: {}", userDetails.getUsername());
        GetMyInfoResponse response = myPageService.getMyInfo(userDetails.getUser().getId());
        log.info(">>>> [Get My Info] Success: {}", userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.onSuccess(response));
    }

    @PatchMapping("/me/updateNickName")
    @Operation(summary = "닉네임 변경", description = "사용자의 닉네임을 변경합니다.")
    public ResponseEntity<ApiResponse<Void>> updateNickname(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody @Valid NicknameUpdateRequest request) {

        log.info(">>>> [Update Nickname] Request UserId: {}, New Nickname: {}", userDetails.getUsername(),
                request.getNickname());
        myPageService.updateNickname(userDetails.getUser().getId(), request.getNickname());
        log.info(">>>> [Update Nickname] Success: {}", userDetails.getUsername());

        return ResponseEntity.ok(ApiResponse.onSuccess(null, "닉네임이 성공적으로 변경되었습니다."));
    }

    @PatchMapping("/me/updateProfileImage")
    @Operation(summary = "프로필 이미지 변경", description = "사용자의 프로필 이미지를 변경합니다.")
    public ResponseEntity<ApiResponse<Void>> updateProfileImage(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody @Valid ProfileImageUpdateRequest request) {

        log.info(">>>> [Update ProfileImage] Request UserId: {}, New ImageId: {}", userDetails.getUsername(),
                request.getProfile_image_id());
        myPageService.updateProfileImage(userDetails.getUser().getId(), request.getProfile_image_id());
        log.info(">>>> [Update ProfileImage] Success: {}", userDetails.getUsername());

        return ResponseEntity.ok(ApiResponse.onSuccess(null, "프로필 이미지가 성공적으로 변경되었습니다."));
    }

    @PostMapping("/me/changePwd")
    @Operation(summary = "비밀번호 변경", description = "사용자의 비밀번호를 변경합니다.")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody @Valid ChangePasswordRequest request) {

        log.info(">>>> [Change Password] Request UserId: {}", userDetails.getUsername());
        myPageService.changePassword(userDetails.getUser().getId(), request.getNewPassword());
        log.info(">>>> [Change Password] Success: {}", userDetails.getUsername());

        return ResponseEntity.ok(ApiResponse.onSuccess(null, "비밀번호 변경이 완료되었습니다."));
    }

    @DeleteMapping("/me/withdraw")
    @Operation(summary = "회원 탈퇴", description = "회원 탈퇴를 요청합니다.")
    public ResponseEntity<ApiResponse<Void>> withdraw(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestHeader("Authorization") String bearerToken) {
        log.info(">>>> [Withdraw] Request UserId: {}", userDetails.getUser().getId());

        String accessToken = "";
        if (bearerToken != null && bearerToken.startsWith("Bearer ")) {
            accessToken = bearerToken.substring(7);
        }

        myPageService.withdraw(userDetails.getUser().getId(), accessToken);
        return ResponseEntity.ok(ApiResponse.onSuccess(null, "회원 탈퇴가 완료되었습니다."));
    }
}
