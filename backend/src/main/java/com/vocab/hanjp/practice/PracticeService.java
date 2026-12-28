package com.vocab.hanjp.practice;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vocab.hanjp.collection.VocabCollectionService;
import com.vocab.hanjp.common.text.TextNormalizer;
import com.vocab.hanjp.word.Word;
import com.vocab.hanjp.word.WordRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PracticeService {

    private static final Logger log = LoggerFactory.getLogger(PracticeService.class);
    private static final int MIN_WORDS_FOR_QUIZ = 4;
    private static final int DEFAULT_HISTORY_LIMIT = 50;
    private static final TypeReference<List<Long>> LONG_LIST_TYPE = new TypeReference<>() {
    };

    private final QuizAttemptRepository attemptRepository;
    private final WordProgressRepository wordProgressRepository;
    private final VocabCollectionService collectionService;
    private final WordRepository wordRepository;
    private final ObjectMapper objectMapper;

    public PracticeService(
            QuizAttemptRepository attemptRepository,
            WordProgressRepository wordProgressRepository,
            VocabCollectionService collectionService,
            WordRepository wordRepository,
            ObjectMapper objectMapper
    ) {
        this.attemptRepository = attemptRepository;
        this.wordProgressRepository = wordProgressRepository;
        this.collectionService = collectionService;
        this.wordRepository = wordRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public AttemptResponse recordAttempt(Long userId, CreateAttemptRequest request) {
        if (request.score() > request.totalQuestions()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Điểm không được lớn hơn số câu hỏi");
        }

        collectionService.requireOwnedEntity(userId, request.collectionId());
        List<Word> words = wordRepository.findByCollectionId(request.collectionId());
        validateUnlockRules(request.quizType(), words);

        Set<Long> allowedWordIds = words.stream()
                .map(Word::getId)
                .collect(Collectors.toSet());

        Set<Long> wrongWordIds = sanitizeWordIds(request.wrongWordIds(), allowedWordIds);
        Set<Long> correctWordIds = sanitizeWordIds(request.correctWordIds(), allowedWordIds);
        correctWordIds.removeAll(wrongWordIds);

        String wrongIdsJson = writeWrongWordIds(new ArrayList<>(wrongWordIds));
        QuizAttempt attempt = new QuizAttempt(
                userId,
                request.collectionId(),
                request.quizType(),
                request.score(),
                request.totalQuestions(),
                request.durationSeconds(),
                wrongIdsJson
        );
        QuizAttempt saved = attemptRepository.save(attempt);

        updateWordProgress(userId, correctWordIds, wrongWordIds);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<AttemptResponse> listAttempts(Long userId, Long collectionId) {
        PageRequest page = PageRequest.of(0, DEFAULT_HISTORY_LIMIT);
        List<QuizAttempt> attempts;
        if (collectionId != null) {
            collectionService.requireOwnedEntity(userId, collectionId);
            attempts = attemptRepository.findByUserIdAndCollectionIdOrderByCompletedAtDescIdDesc(
                    userId,
                    collectionId,
                    page
            );
        } else {
            attempts = attemptRepository.findByUserIdOrderByCompletedAtDescIdDesc(userId, page);
        }
        return attempts.stream().map(this::toResponse).toList();
    }

    private void validateUnlockRules(QuizType quizType, List<Word> words) {
        if (words.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bộ từ chưa có từ vựng nào để luyện tập");
        }
        if (quizType == QuizType.FLASHCARD) {
            return;
        }
        if (words.size() < MIN_WORDS_FOR_QUIZ) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Bộ từ cần ít nhất 4 từ để mở khoá bài luyện tập này"
            );
        }
        if (quizType == QuizType.MULTIPLE_CHOICE) {
            Set<String> distinctMeanings = new HashSet<>();
            for (Word word : words) {
                String key = TextNormalizer.normalizeKey(word.getMeaning());
                if (!key.isEmpty()) {
                    distinctMeanings.add(key);
                }
            }
            if (distinctMeanings.size() < MIN_WORDS_FOR_QUIZ) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Trắc nghiệm cần ít nhất 4 nghĩa khác nhau để tránh trùng đáp án"
                );
            }
        }
    }

    private Set<Long> sanitizeWordIds(List<Long> rawIds, Set<Long> allowedWordIds) {
        Set<Long> cleaned = new LinkedHashSet<>();
        if (rawIds == null) {
            return cleaned;
        }
        for (Long id : rawIds) {
            if (id != null && allowedWordIds.contains(id)) {
                cleaned.add(id);
            }
        }
        return cleaned;
    }

    private void updateWordProgress(Long userId, Set<Long> correctWordIds, Set<Long> wrongWordIds) {
        Set<Long> allWordIds = new LinkedHashSet<>(correctWordIds);
        allWordIds.addAll(wrongWordIds);
        if (allWordIds.isEmpty()) {
            return;
        }

        Map<Long, WordProgress> existingMap = new HashMap<>();
        for (WordProgress progress : wordProgressRepository.findByUserIdAndWordIdIn(userId, allWordIds)) {
            existingMap.put(progress.getWordId(), progress);
        }

        Instant now = Instant.now();
        List<WordProgress> toSave = new ArrayList<>();
        for (Long wordId : allWordIds) {
            WordProgress progress = existingMap.getOrDefault(wordId, new WordProgress(userId, wordId));
            if (wrongWordIds.contains(wordId)) {
                progress.recordWrong(now);
            } else {
                progress.recordCorrect(now);
            }
            toSave.add(progress);
        }
        wordProgressRepository.saveAll(toSave);
    }

    private String writeWrongWordIds(List<Long> wrongWordIds) {
        try {
            return objectMapper.writeValueAsString(wrongWordIds);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Could not serialize wrong word ids", ex);
        }
    }

    private List<Long> readWrongWordIds(String json) {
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

    private AttemptResponse toResponse(QuizAttempt attempt) {
        return new AttemptResponse(
                attempt.getId(),
                attempt.getCollectionId(),
                attempt.getQuizType(),
                attempt.getScore(),
                attempt.getTotalQuestions(),
                attempt.getDurationSeconds(),
                readWrongWordIds(attempt.getWrongWordIdsJson()),
                attempt.getCompletedAt()
        );
    }
}
