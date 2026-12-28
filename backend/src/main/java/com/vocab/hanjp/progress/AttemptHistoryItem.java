package com.vocab.hanjp.progress;

import com.vocab.hanjp.collection.Language;
import com.vocab.hanjp.practice.QuizType;
import java.time.Instant;
import java.util.List;

public record AttemptHistoryItem(
        Long id,
        Long collectionId,
        String collectionTitle,
        Language language,
        QuizType quizType,
        int score,
        int totalQuestions,
        int durationSeconds,
        int wrongCount,
        List<Long> wrongWordIds,
        Instant completedAt
) {
}
