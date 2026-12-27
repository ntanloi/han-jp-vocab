package com.vocab.hanjp.auth;

import java.time.Instant;

public record AuthenticatedUser(
        Long id,
        String email,
        String displayName,
        Instant createdAt
) {
    public static AuthenticatedUser from(User user) {
        return new AuthenticatedUser(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getCreatedAt()
        );
    }
}
