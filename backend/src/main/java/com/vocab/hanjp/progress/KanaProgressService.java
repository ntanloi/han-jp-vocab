package com.vocab.hanjp.progress;

import com.vocab.hanjp.common.text.TextNormalizer;
import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class KanaProgressService {

    private final KanaProgressRepository repository;

    public KanaProgressService(KanaProgressRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<KanaProgressResponse> list(Long userId, ScriptType scriptType) {
        List<KanaProgress> items = scriptType == null
                ? repository.findByUserId(userId)
                : repository.findByUserIdAndScriptType(userId, scriptType);
        return items.stream().map(KanaProgressResponse::from).toList();
    }

    @Transactional
    public List<KanaProgressResponse> saveResults(Long userId, SaveKanaResultsRequest request) {
        Map<String, KanaProgress> existingMap = new HashMap<>();
        for (KanaProgress progress : repository.findByUserId(userId)) {
            existingMap.put(buildKey(progress.getScriptType(), progress.getKanaChar()), progress);
        }

        Instant now = Instant.now();
        Map<String, KanaProgress> touched = new LinkedHashMap<>();

        for (KanaResultItem item : request.results()) {
            String kanaChar = TextNormalizer.normalize(item.kanaChar());
            if (kanaChar.isEmpty()) {
                continue;
            }
            String key = buildKey(item.scriptType(), kanaChar);
            KanaProgress progress = existingMap.get(key);
            if (progress == null) {
                progress = new KanaProgress(userId, kanaChar, item.scriptType());
                existingMap.put(key, progress);
            }
            progress.recordResult(item.correct(), now);
            touched.put(key, progress);
        }

        if (touched.isEmpty()) {
            return List.of();
        }
        return repository.saveAll(touched.values()).stream()
                .map(KanaProgressResponse::from)
                .toList();
    }

    private String buildKey(ScriptType scriptType, String kanaChar) {
        return scriptType.name() + ":" + kanaChar;
    }
}
