package com.vocab.hanjp.progress;

import java.util.List;

public record ProgressOverviewResponse(
        ProgressSummaryResponse summary,
        List<AttemptHistoryItem> recentAttempts,
        List<WrongWordItem> wrongWords,
        List<WrongWordItem> dueWords
) {
}
