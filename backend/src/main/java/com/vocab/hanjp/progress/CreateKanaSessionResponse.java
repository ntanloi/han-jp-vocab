package com.vocab.hanjp.progress;

import java.time.LocalDate;
import java.util.List;

public record CreateKanaSessionResponse(
        String sessionId,
        String lessonId,
        LocalDate activityDate,
        int accuracyPercent,
        int xp,
        boolean duplicate,
        List<KanaProgressResponse> updatedProgress
) {
}
