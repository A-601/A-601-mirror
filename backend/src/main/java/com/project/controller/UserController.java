package com.project.controller;

import com.project.common.auth.CustomUserDetails;
import com.project.dto.TutorialResponse;
import com.project.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "User", description = "User Management")
public class UserController {

    private final UserService userService;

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
