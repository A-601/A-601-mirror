package com.project.common.auth;

public interface GoogleIdTokenVerifier {
    GooglePayload verify(String credential);
}
