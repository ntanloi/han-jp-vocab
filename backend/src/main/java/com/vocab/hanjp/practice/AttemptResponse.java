package com.vocab.hanjp.practice;

import java.time.Instant;
import java.util.List;

public record AttemptResponse(
        Long id,
        Long collectionId,
        QuizType quizType,
        int score,
        int totalQuestions,
        int durationSeconds,
        List<Long> wrongWordIds,
        Instant completedAt
) {
}
