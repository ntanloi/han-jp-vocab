package com.vocab.hanjp.collection;

import com.vocab.hanjp.common.text.TextNormalizer;
import com.vocab.hanjp.word.Word;
import com.vocab.hanjp.word.WordRepository;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class VocabCollectionService {

    private final VocabCollectionRepository collectionRepository;
    private final WordRepository wordRepository;

    public VocabCollectionService(
            VocabCollectionRepository collectionRepository,
            WordRepository wordRepository
    ) {
        this.collectionRepository = collectionRepository;
        this.wordRepository = wordRepository;
    }

    @Transactional(readOnly = true)
    public List<CollectionResponse> list(Long userId, Language language, String query) {
        List<VocabCollection> collections = language == null
                ? collectionRepository.findByUserIdOrderByUpdatedAtDescIdDesc(userId)
                : collectionRepository.findByUserIdAndLanguageOrderByUpdatedAtDescIdDesc(userId, language);

        String normalizedQuery = TextNormalizer.normalizeKey(query);
        if (!normalizedQuery.isEmpty()) {
            collections = collections.stream()
                    .filter(item -> matchesQuery(item, normalizedQuery))
                    .toList();
        }

        if (collections.isEmpty()) {
            return List.of();
        }

        List<Long> ids = collections.stream().map(VocabCollection::getId).toList();
        Map<Long, int[]> statsMap = loadStatsMap(ids);

        return collections.stream()
                .map(item -> {
                    int[] stats = statsMap.getOrDefault(item.getId(), new int[]{0, 0});
                    return CollectionResponse.from(item, stats[0], stats[1]);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public CollectionResponse get(Long userId, Long collectionId) {
        VocabCollection collection = requireOwnedEntity(userId, collectionId);
        List<Word> words = wordRepository.findByCollectionId(collectionId);
        int distinctMeanings = countDistinctMeanings(words);
        return CollectionResponse.from(collection, words.size(), distinctMeanings);
    }

    @Transactional
    public CollectionResponse create(Long userId, CollectionRequest request) {
        String title = TextNormalizer.normalize(request.title());
        if (title.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên bộ từ không được để trống");
        }
        VocabCollection entity = new VocabCollection(
                userId,
                title,
                request.language(),
                request.collectionType(),
                TextNormalizer.nullableTrim(request.description())
        );
        VocabCollection saved = collectionRepository.save(entity);
        return CollectionResponse.from(saved, 0, 0);
    }

    @Transactional
    public CollectionResponse update(Long userId, Long collectionId, CollectionRequest request) {
        VocabCollection entity = requireOwnedEntity(userId, collectionId);
        String title = TextNormalizer.normalize(request.title());
        if (title.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên bộ từ không được để trống");
        }
        entity.update(
                title,
                request.language(),
                request.collectionType(),
                TextNormalizer.nullableTrim(request.description())
        );
        VocabCollection saved = collectionRepository.save(entity);
        List<Word> words = wordRepository.findByCollectionId(collectionId);
        return CollectionResponse.from(saved, words.size(), countDistinctMeanings(words));
    }

    @Transactional
    public void delete(Long userId, Long collectionId) {
        VocabCollection entity = requireOwnedEntity(userId, collectionId);
        collectionRepository.delete(entity);
    }

    @Transactional(readOnly = true)
    public VocabCollection requireOwnedEntity(Long userId, Long collectionId) {
        return collectionRepository.findByIdAndUserId(collectionId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bộ từ"));
    }

    private Map<Long, int[]> loadStatsMap(List<Long> collectionIds) {
        Map<Long, int[]> statsMap = new HashMap<>();
        List<Object[]> rows = wordRepository.countStatsByCollectionIds(collectionIds);
        for (Object[] row : rows) {
            Long id = ((Number) row[0]).longValue();
            int wordCount = ((Number) row[1]).intValue();
            int distinctMeaningCount = ((Number) row[2]).intValue();
            statsMap.put(id, new int[]{wordCount, distinctMeaningCount});
        }
        return statsMap;
    }

    private int countDistinctMeanings(List<Word> words) {
        Set<String> meanings = new HashSet<>();
        for (Word word : words) {
            String key = TextNormalizer.normalizeKey(word.getMeaning());
            if (!key.isEmpty()) {
                meanings.add(key);
            }
        }
        return meanings.size();
    }

    private boolean matchesQuery(VocabCollection collection, String normalizedQuery) {
        String title = TextNormalizer.normalizeKey(collection.getTitle());
        String description = TextNormalizer.normalizeKey(collection.getDescription());
        return title.contains(normalizedQuery) || description.contains(normalizedQuery);
    }
}
