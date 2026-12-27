package com.vocab.hanjp.common.health;

import java.time.Instant;

public record HealthResponse(
        String status,
        String database,
        String service,
        Instant timestamp
) {
}
