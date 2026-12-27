package com.vocab.hanjp.auth;

import org.springframework.http.ResponseCookie;

public record AuthResult(
        AuthResponse user,
        ResponseCookie cookie
) {
}
