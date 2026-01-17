package com.project.controller;

import com.project.dto.LoginRequest;
import com.project.dto.TokenResponse;
import com.project.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Auth", description = "Authentication Management")
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "로그인", description = "LoginId와 Password로 JWT 토큰을 발급받습니다.")
    @PostMapping("/login")
    public ResponseEntity<TokenResponse> login(@RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @Operation(summary = "토큰 갱신", description = "Refresh Token을 이용하여 새로운 Access/Refresh Token을 발급받습니다.")
    @PostMapping("/refresh")
    public ResponseEntity<TokenResponse> refresh(@RequestHeader("RefreshToken") String refreshToken) {
        // Bearer 접두어 제거 처리 (혹시 모를 상황 대비)
        if (refreshToken.startsWith("Bearer ")) {
            refreshToken = refreshToken.substring(7);
        }
        return ResponseEntity.ok(authService.refresh(refreshToken));
    }

    @Operation(summary = "비밀번호 암호화 (Dev Helper)", description = "DB 직접 입력을 위한 BCrypt 해시 생성")
    @GetMapping("/encrypt")
    public ResponseEntity<String> encryptPassword(@RequestParam String password) {
        return ResponseEntity.ok(authService.encryptPassword(password));
    }
}
