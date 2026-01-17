package com.project.service;

import com.project.common.auth.JwtProvider;
import com.project.domain.user.User;
import com.project.dto.LoginRequest;
import com.project.dto.TokenResponse;
import com.project.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;

    @Transactional
    public TokenResponse login(LoginRequest request) {
        User user = userRepository.findByLoginId(request.getLoginId())
                .orElseThrow(() -> new UsernameNotFoundException("유저를 찾을 수 없습니다."));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BadCredentialsException("비밀번호가 일치하지 않습니다.");
        }

        // Use LoginID (String) instead of PK (Long) for JWT Subject to match Redis logic
        String accessToken = jwtProvider.createAccessToken(user.getLoginId(), "USER");
        String refreshToken = jwtProvider.createRefreshToken(user.getLoginId());

        return new TokenResponse(accessToken, refreshToken, user.getNickname());
    }

    public TokenResponse refresh(String refreshToken) {
        if (!jwtProvider.validateToken(refreshToken)) {
            throw new IllegalArgumentException("Invalid or Expired Refresh Token");
        }
        
        String loginId = jwtProvider.getSubject(refreshToken);
        User user = userRepository.findByLoginId(loginId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        // Rotate Tokens
        String newAccessToken = jwtProvider.createAccessToken(loginId, "USER");
        String newRefreshToken = jwtProvider.createRefreshToken(loginId);

        return new TokenResponse(newAccessToken, newRefreshToken, user.getNickname());
    }

    public String encryptPassword(String password) {
        return passwordEncoder.encode(password);
    }
}
