package com.project.common.auth;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.project.common.exception.GoogleApiErrorException;
import com.project.common.exception.InvalidTokenException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.Collections;

@Component
public class GoogleIdTokenVerifierImpl implements com.project.common.auth.GoogleIdTokenVerifier {

    private final GoogleIdTokenVerifier verifier;

    public GoogleIdTokenVerifierImpl(
            @Value("${spring.security.oauth2.client.registration.google.client-id}") String clientId) {
        NetHttpTransport transport = new NetHttpTransport();
        GsonFactory jsonFactory = new GsonFactory();

        this.verifier = new GoogleIdTokenVerifier.Builder(transport, jsonFactory)
                .setAudience(Collections.singletonList(clientId))
                .setIssuer("https://accounts.google.com") // Also allows "accounts.google.com" by default logic in
                                                          // recent versions, or we can explicit check
                .build();
    }

    @Override
    public GooglePayload verify(String credential) {
        GoogleIdToken idToken;
        try {
            idToken = verifier.verify(credential);
        } catch (GeneralSecurityException | IOException e) {
            throw new GoogleApiErrorException("구글 API 연동 중 오류가 발생했습니다.", e);
        }

        if (idToken == null) {
            throw new InvalidTokenException("유효하지 않거나 만료된 구글 ID 토큰입니다.");
        }

        GoogleIdToken.Payload payload = idToken.getPayload();

        // 추가 검증: iss가 accounts.google.com인 경우도 허용되어야 함 (라이브러리가 기본 처리하지만 명시적으로 체크 가능)
        // 여기서는 라이브러리 검증(null 반환 여부)을 신뢰.

        String sub = payload.getSubject();
        String email = payload.getEmail();
        String name = (String) payload.get("name");

        return new GooglePayload(sub, email, name);
    }
}
