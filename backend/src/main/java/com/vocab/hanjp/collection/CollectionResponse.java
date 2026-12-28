package com.vocab.hanjp.collection;

import java.time.Instant;

public record CollectionResponse(
        Long id,
        String title,
        Language language,
        CollectionType collectionType,
        String description,
        int wordCount,
        int distinctMeaningCount,
        boolean practiceUnlocked,
        boolean multipleChoiceUnlocked,
        int wordsNeeded,
        Instant createdAt,
        Instant updatedAt
) {
    public static final int MIN_WORDS_FOR_PRACTICE = 4;

    public static CollectionResponse from(
            VocabCollection collection,
            int wordCount,
            int distinctMeaningCount
    ) {
        int wordsNeeded = Math.max(0, MIN_WORDS_FOR_PRACTICE - wordCount);
        boolean practiceUnlocked = wordCount >= MIN_WORDS_FOR_PRACTICE;
        boolean multipleChoiceUnlocked = practiceUnlocked && distinctMeaningCount >= MIN_WORDS_FOR_PRACTICE;
        return new CollectionResponse(
                collection.getId(),
                collection.getTitle(),
                collection.getLanguage(),
                collection.getCollectionType(),
                collection.getDescription(),
                wordCount,
                distinctMeaningCount,
                practiceUnlocked,
                multipleChoiceUnlocked,
                wordsNeeded,
                collection.getCreatedAt(),
                collection.getUpdatedAt()
        );
    }
}
