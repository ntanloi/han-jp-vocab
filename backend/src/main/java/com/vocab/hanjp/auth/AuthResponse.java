package com.vocab.hanjp.auth;

import java.time.Instant;

public record AuthResponse(
        Long id,
        String email,
        String displayName,
        Instant createdAt
) {
    public static AuthResponse from(User user) {
        return new AuthResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getCreatedAt()
        );
    }

    public static AuthResponse from(AuthenticatedUser user) {
        return new AuthResponse(
                user.id(),
                user.email(),
                user.displayName(),
                user.createdAt()
        );
    }
}
