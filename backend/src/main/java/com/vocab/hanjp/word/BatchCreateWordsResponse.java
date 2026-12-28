package com.vocab.hanjp.word;

import java.util.List;

public record BatchCreateWordsResponse(
        List<WordResponse> created,
        int createdCount,
        int skippedCount,
        List<String> duplicateTerms
) {
}
