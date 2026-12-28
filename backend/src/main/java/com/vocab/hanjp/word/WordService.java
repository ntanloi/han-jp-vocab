package com.vocab.hanjp.word;

import com.vocab.hanjp.collection.VocabCollection;
import com.vocab.hanjp.collection.VocabCollectionRepository;
import com.vocab.hanjp.collection.VocabCollectionService;
import com.vocab.hanjp.common.text.TextNormalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class WordService {

    private final WordRepository wordRepository;
    private final VocabCollectionService collectionService;
    private final VocabCollectionRepository collectionRepository;

    public WordService(
            WordRepository wordRepository,
            VocabCollectionService collectionService,
            VocabCollectionRepository collectionRepository
    ) {
        this.wordRepository = wordRepository;
        this.collectionService = collectionService;
        this.collectionRepository = collectionRepository;
    }

    @Transactional(readOnly = true)
    public List<WordResponse> listByCollection(Long userId, Long collectionId) {
        collectionService.requireOwnedEntity(userId, collectionId);
        List<Word> words = wordRepository.findByCollectionIdOrderByCreatedAtDescIdDesc(collectionId);

        Map<String, Integer> termCounts = new HashMap<>();
        for (Word word : words) {
            String key = TextNormalizer.normalizeKey(word.getTerm());
            termCounts.merge(key, 1, Integer::sum);
        }

        return words.stream()
                .map(word -> {
                    String key = TextNormalizer.normalizeKey(word.getTerm());
                    return WordResponse.from(word, termCounts.getOrDefault(key, 0) > 1);
                })
                .toList();
    }

    @Transactional
    public WordResponse createSingle(Long userId, Long collectionId, WordRequest request) {
        VocabCollection collection = collectionService.requireOwnedEntity(userId, collectionId);
        String term = requireNonBlank(request.term(), "Từ không được để trống");
        String meaning = requireNonBlank(request.meaning(), "Nghĩa không được để trống");
        String termKey = TextNormalizer.normalizeKey(term);

        boolean duplicate = wordRepository.findByCollectionId(collectionId).stream()
                .anyMatch(existing -> TextNormalizer.normalizeKey(existing.getTerm()).equals(termKey));

        Word word = new Word(
                collectionId,
                term,
                TextNormalizer.nullableTrim(request.reading()),
                meaning,
                TextNormalizer.nullableTrim(request.exampleSentence()),
                TextNormalizer.nullableTrim(request.note())
        );
        Word saved = wordRepository.save(word);
        collection.touch();
        collectionRepository.save(collection);

        return WordResponse.from(saved, duplicate);
    }

    @Transactional
    public BatchCreateWordsResponse createBatch(
            Long userId,
            Long collectionId,
            BatchCreateWordsRequest request
    ) {
        VocabCollection collection = collectionService.requireOwnedEntity(userId, collectionId);
        List<Word> existingWords = wordRepository.findByCollectionId(collectionId);

        Set<String> seenKeys = new HashSet<>();
        for (Word existing : existingWords) {
            seenKeys.add(TextNormalizer.normalizeKey(existing.getTerm()));
        }

        boolean skipDuplicates = request.shouldSkipDuplicates();
        List<Word> toSave = new ArrayList<>();
        List<Boolean> savedDuplicateFlags = new ArrayList<>();
        Set<String> duplicateTerms = new LinkedHashSet<>();
        int skippedCount = 0;

        for (WordRequest item : request.words()) {
            String term = requireNonBlank(item.term(), "Từ không được để trống");
            String meaning = requireNonBlank(item.meaning(), "Nghĩa không được để trống");
            String termKey = TextNormalizer.normalizeKey(term);

            boolean isDuplicate = seenKeys.contains(termKey);
            if (isDuplicate) {
                duplicateTerms.add(term);
                if (skipDuplicates) {
                    skippedCount++;
                    continue;
                }
            }

            seenKeys.add(termKey);
            toSave.add(new Word(
                    collectionId,
                    term,
                    TextNormalizer.nullableTrim(item.reading()),
                    meaning,
                    TextNormalizer.nullableTrim(item.exampleSentence()),
                    TextNormalizer.nullableTrim(item.note())
            ));
            savedDuplicateFlags.add(isDuplicate);
        }

        List<WordResponse> createdResponses = new ArrayList<>();
        if (!toSave.isEmpty()) {
            List<Word> savedWords = wordRepository.saveAll(toSave);
            for (int i = 0; i < savedWords.size(); i++) {
                createdResponses.add(WordResponse.from(savedWords.get(i), savedDuplicateFlags.get(i)));
            }
            collection.touch();
            collectionRepository.save(collection);
        }

        return new BatchCreateWordsResponse(
                createdResponses,
                createdResponses.size(),
                skippedCount,
                new ArrayList<>(duplicateTerms)
        );
    }

    @Transactional
    public WordResponse update(Long userId, Long wordId, WordRequest request) {
        Word word = wordRepository.findById(wordId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy từ vựng"));
        VocabCollection collection = collectionService.requireOwnedEntity(userId, word.getCollectionId());

        String term = requireNonBlank(request.term(), "Từ không được để trống");
        String meaning = requireNonBlank(request.meaning(), "Nghĩa không được để trống");
        String termKey = TextNormalizer.normalizeKey(term);

        boolean duplicate = wordRepository.findByCollectionId(word.getCollectionId()).stream()
                .filter(existing -> !existing.getId().equals(wordId))
                .anyMatch(existing -> TextNormalizer.normalizeKey(existing.getTerm()).equals(termKey));

        word.update(
                term,
                TextNormalizer.nullableTrim(request.reading()),
                meaning,
                TextNormalizer.nullableTrim(request.exampleSentence()),
                TextNormalizer.nullableTrim(request.note())
        );
        Word saved = wordRepository.save(word);
        collection.touch();
        collectionRepository.save(collection);

        return WordResponse.from(saved, duplicate);
    }

    @Transactional
    public void delete(Long userId, Long wordId) {
        Word word = wordRepository.findById(wordId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy từ vựng"));
        VocabCollection collection = collectionService.requireOwnedEntity(userId, word.getCollectionId());
        wordRepository.delete(word);
        collection.touch();
        collectionRepository.save(collection);
    }

    private String requireNonBlank(String value, String errorMessage) {
        String normalized = TextNormalizer.normalize(value);
        if (normalized.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, errorMessage);
        }
        return normalized;
    }
}
