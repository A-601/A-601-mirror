package com.project.controller;

import com.project.common.ApiResponse;
import com.project.common.auth.CustomUserDetails;
import com.project.dto.mypage.GetMyInfoResponse;
import com.project.service.MyPageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
}
