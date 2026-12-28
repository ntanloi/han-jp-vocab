package com.vocab.hanjp.progress;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vocab.hanjp.collection.VocabCollection;
import com.vocab.hanjp.collection.VocabCollectionRepository;
import com.vocab.hanjp.practice.QuizAttempt;
import com.vocab.hanjp.practice.QuizAttemptRepository;
import com.vocab.hanjp.practice.WordProgress;
import com.vocab.hanjp.practice.WordProgressRepository;
import com.vocab.hanjp.word.Word;
import com.vocab.hanjp.word.WordRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProgressService {

    private static final Logger log = LoggerFactory.getLogger(ProgressService.class);
    private static final int RECENT_ATTEMPTS_LIMIT = 30;
    private static final int WRONG_WORDS_LIMIT = 50;
    private static final int KANA_TOTAL_COUNT = 208;
    private static final int HANGUL_TOTAL_COUNT = 40;
    private static final int KANA_MASTERED_LEVEL = 3;
    private static final TypeReference<List<Long>> LONG_LIST_TYPE = new TypeReference<>() {
    };

    private final VocabCollectionRepository collectionRepository;
    private final WordRepository wordRepository;
    private final WordProgressRepository wordProgressRepository;
    private final QuizAttemptRepository attemptRepository;
    private final KanaProgressRepository kanaProgressRepository;
    private final ObjectMapper objectMapper;

    public ProgressService(
            VocabCollectionRepository collectionRepository,
            WordRepository wordRepository,
            WordProgressRepository wordProgressRepository,
            QuizAttemptRepository attemptRepository,
            KanaProgressRepository kanaProgressRepository,
            ObjectMapper objectMapper
    ) {
        this.collectionRepository = collectionRepository;
        this.wordRepository = wordRepository;
        this.wordProgressRepository = wordProgressRepository;
        this.attemptRepository = attemptRepository;
        this.kanaProgressRepository = kanaProgressRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public ProgressOverviewResponse getOverview(Long userId) {
        List<VocabCollection> collections = collectionRepository.findByUserIdOrderByUpdatedAtDescIdDesc(userId);
        Map<Long, VocabCollection> collectionMap = new HashMap<>();
        for (VocabCollection c : collections) {
            collectionMap.put(c.getId(), c);
        }

        int totalWords = 0;
        if (!collectionMap.isEmpty()) {
            for (Object[] row : wordRepository.countStatsByCollectionIds(collectionMap.keySet())) {
                totalWords += ((Number) row[1]).intValue();
            }
        }

        List<WordProgress> wordProgressList = wordProgressRepository.findByUserId(userId);
        Instant now = Instant.now();
        int totalCorrect = 0;
        int totalWrong = 0;
        List<WordProgress> wrongCandidates = new ArrayList<>();
        List<WordProgress> dueCandidates = new ArrayList<>();
        for (WordProgress progress : wordProgressList) {
            totalCorrect += progress.getCorrectCount();
            totalWrong += progress.getWrongCount();
            if (progress.getWrongCount() > 0) {
                wrongCandidates.add(progress);
            }
            if (progress.getNextReviewAt() != null && !progress.getNextReviewAt().isAfter(now)) {
                dueCandidates.add(progress);
            }
        }

        wrongCandidates.sort(Comparator
                .comparingInt((WordProgress p) -> p.getWrongCount() - p.getCorrectCount()).reversed()
                .thenComparing(Comparator.comparingInt(WordProgress::getWrongCount).reversed())
                .thenComparing(WordProgress::getLastPracticedAt, Comparator.nullsLast(Comparator.reverseOrder())));

        dueCandidates.sort(Comparator.comparing(WordProgress::getNextReviewAt));

        List<WrongWordItem> wrongWordItems = resolveWordItems(wrongCandidates, collectionMap);
        List<WrongWordItem> dueWordItems = resolveWordItems(dueCandidates, collectionMap);

        long totalAttempts = attemptRepository.countByUserId(userId);
        List<QuizAttempt> attempts = attemptRepository.findByUserIdOrderByCompletedAtDescIdDesc(
                userId,
                PageRequest.of(0, RECENT_ATTEMPTS_LIMIT)
        );
        List<AttemptHistoryItem> historyItems = new ArrayList<>();
        for (QuizAttempt attempt : attempts) {
            VocabCollection collection = collectionMap.get(attempt.getCollectionId());
            if (collection == null) {
                continue;
            }
            List<Long> wrongIds = parseWrongWordIds(attempt.getWrongWordIdsJson());
            historyItems.add(new AttemptHistoryItem(
                    attempt.getId(),
                    attempt.getCollectionId(),
                    collection.getTitle(),
                    collection.getLanguage(),
                    attempt.getQuizType(),
                    attempt.getScore(),
                    attempt.getTotalQuestions(),
                    attempt.getDurationSeconds(),
                    wrongIds.size(),
                    wrongIds,
                    attempt.getCompletedAt()
            ));
        }

        List<KanaProgress> alphabetProgress = kanaProgressRepository.findByUserId(userId);
        int kanaMastered = (int) alphabetProgress.stream()
                .filter(item -> item.getScriptType() != ScriptType.HANGUL && item.getMasteryLevel() >= KANA_MASTERED_LEVEL)
                .count();
        int hangulMastered = (int) alphabetProgress.stream()
                .filter(item -> item.getScriptType() == ScriptType.HANGUL && item.getMasteryLevel() >= KANA_MASTERED_LEVEL)
                .count();

        int totalAnswered = totalCorrect + totalWrong;
        int accuracyPercent = totalAnswered > 0
                ? Math.round((totalCorrect * 100.0f) / totalAnswered)
                : 0;

        ProgressSummaryResponse summary = new ProgressSummaryResponse(
                collections.size(),
                totalWords,
                wordProgressList.size(),
                totalAttempts,
                totalCorrect,
                totalAnswered,
                accuracyPercent,
                wrongWordItems.size(),
                dueWordItems.size(),
                kanaMastered,
                KANA_TOTAL_COUNT,
                hangulMastered,
                HANGUL_TOTAL_COUNT
        );

        return new ProgressOverviewResponse(summary, historyItems, wrongWordItems, dueWordItems);
    }

    @Transactional
    public int saveWordReview(Long userId, SaveWordReviewRequest request) {
        Set<Long> ownedCollectionIds = collectionRepository
                .findByUserIdOrderByUpdatedAtDescIdDesc(userId).stream()
                .map(VocabCollection::getId)
                .collect(Collectors.toSet());
        if (ownedCollectionIds.isEmpty()) {
            return 0;
        }

        Set<Long> requestedWordIds = request.results().stream()
                .map(ReviewWordResultItem::wordId)
                .collect(Collectors.toCollection(LinkedHashSet::new));

        Set<Long> validWordIds = wordRepository.findAllById(requestedWordIds).stream()
                .filter(word -> ownedCollectionIds.contains(word.getCollectionId()))
                .map(Word::getId)
                .collect(Collectors.toSet());
        if (validWordIds.isEmpty()) {
            return 0;
        }

        Map<Long, WordProgress> existingMap = new HashMap<>();
        for (WordProgress progress : wordProgressRepository.findByUserIdAndWordIdIn(userId, validWordIds)) {
            existingMap.put(progress.getWordId(), progress);
        }

        Instant now = Instant.now();
        Map<Long, WordProgress> touched = new LinkedHashMap<>();
        for (ReviewWordResultItem item : request.results()) {
            if (!validWordIds.contains(item.wordId())) {
                continue;
            }
            WordProgress progress = existingMap.get(item.wordId());
            if (progress == null) {
                progress = new WordProgress(userId, item.wordId());
                existingMap.put(item.wordId(), progress);
            }
            if (item.correct()) {
                progress.recordCorrect(now);
            } else {
                progress.recordWrong(now);
            }
            touched.put(item.wordId(), progress);
        }

        if (touched.isEmpty()) {
            return 0;
        }
        return wordProgressRepository.saveAll(touched.values()).size();
    }

    private List<WrongWordItem> resolveWordItems(
            List<WordProgress> candidates,
            Map<Long, VocabCollection> collectionMap
    ) {
        if (candidates.isEmpty() || collectionMap.isEmpty()) {
            return List.of();
        }
        List<Long> candidateWordIds = candidates.stream()
                .map(WordProgress::getWordId)
                .toList();
        Map<Long, Word> wordMap = new HashMap<>();
        for (Word word : wordRepository.findAllById(candidateWordIds)) {
            if (collectionMap.containsKey(word.getCollectionId())) {
                wordMap.put(word.getId(), word);
            }
        }

        List<WrongWordItem> items = new ArrayList<>();
        for (WordProgress progress : candidates) {
            Word word = wordMap.get(progress.getWordId());
            if (word == null) {
                continue;
            }
            VocabCollection collection = collectionMap.get(word.getCollectionId());
            if (collection == null) {
                continue;
            }
            items.add(new WrongWordItem(
                    word.getId(),
                    collection.getId(),
                    collection.getTitle(),
                    collection.getLanguage(),
                    word.getTerm(),
                    word.getReading(),
                    word.getMeaning(),
                    progress.getCorrectCount(),
                    progress.getWrongCount(),
                    progress.getLastPracticedAt(),
                    progress.getNextReviewAt()
            ));
            if (items.size() >= WRONG_WORDS_LIMIT) {
                break;
            }
        }
        return items;
    }

    private List<Long> parseWrongWordIds(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, LONG_LIST_TYPE);
        } catch (JsonProcessingException ex) {
            log.warn("Failed to parse wrong_word_ids_json: {}", ex.getMessage());
            return List.of();
        }
    }
}
