package com.vocab.hanjp.word;

import java.time.Instant;

public record WordResponse(
        Long id,
        Long collectionId,
        String term,
        String reading,
        String meaning,
        String exampleSentence,
        String note,
        boolean duplicate,
        Instant createdAt,
        Instant updatedAt
) {
    public static WordResponse from(Word word, boolean duplicate) {
        return new WordResponse(
                word.getId(),
                word.getCollectionId(),
                word.getTerm(),
                word.getReading(),
                word.getMeaning(),
                word.getExampleSentence(),
                word.getNote(),
                duplicate,
                word.getCreatedAt(),
                word.getUpdatedAt()
        );
    }
}
