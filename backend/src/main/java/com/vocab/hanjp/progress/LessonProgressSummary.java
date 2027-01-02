package com.vocab.hanjp.progress;

public record LessonProgressSummary(
        String lessonId,
        int times,
        int bestAccuracy
) {
}
