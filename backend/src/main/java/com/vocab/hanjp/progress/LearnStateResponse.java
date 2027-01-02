package com.vocab.hanjp.progress;

import java.util.List;

public record LearnStateResponse(
        List<LessonProgressSummary> lessons,
        int streakDays,
        int todayXp,
        int dueCount
) {
}
