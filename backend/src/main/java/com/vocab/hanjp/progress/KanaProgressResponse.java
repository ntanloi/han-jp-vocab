package com.vocab.hanjp.progress;

import java.time.Instant;

public record KanaProgressResponse(
        Long id,
        String kanaChar,
        ScriptType scriptType,
        int masteryLevel,
        int strength,
        Instant nextReviewAt,
        int correctCount,
        int wrongCount,
        Instant lastPracticedAt
) {
    public static KanaProgressResponse from(KanaProgress progress) {
        return new KanaProgressResponse(
                progress.getId(),
                progress.getKanaChar(),
                progress.getScriptType(),
                progress.getMasteryLevel(),
                progress.getStrength(),
                progress.getNextReviewAt(),
                progress.getCorrectCount(),
                progress.getWrongCount(),
                progress.getLastPracticedAt()
        );
    }
}
