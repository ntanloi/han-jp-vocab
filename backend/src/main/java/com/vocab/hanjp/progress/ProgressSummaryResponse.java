package com.vocab.hanjp.progress;

public record ProgressSummaryResponse(
        int totalCollections,
        int totalWords,
        int practicedWords,
        long totalAttempts,
        int totalCorrectAnswers,
        int totalQuestionsAnswered,
        int accuracyPercent,
        int wrongWordsCount,
        int dueWordsCount,
        int kanaMasteredCount,
        int kanaTotalCount,
        int hangulMasteredCount,
        int hangulTotalCount
) {
}
