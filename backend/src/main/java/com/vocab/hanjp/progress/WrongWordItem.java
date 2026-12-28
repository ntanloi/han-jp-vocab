package com.vocab.hanjp.progress;

import com.vocab.hanjp.collection.Language;
import java.time.Instant;

public record WrongWordItem(
        Long wordId,
        Long collectionId,
        String collectionTitle,
        Language language,
        String term,
        String reading,
        String meaning,
        int correctCount,
        int wrongCount,
        Instant lastPracticedAt,
        Instant nextReviewAt
) {
}
