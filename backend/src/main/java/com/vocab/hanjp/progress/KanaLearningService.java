package com.vocab.hanjp.progress;

import com.vocab.hanjp.common.text.TextNormalizer;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class KanaLearningService {

    private static final int BASE_XP = 10;
    private static final int PERFECT_BONUS_XP = 5;
    private static final Set<String> EXCLUDED_SPECIAL_CHARS = Set.of("っ", "ッ", "ー");

    private final KanaSessionRepository sessionRepository;
    private final KanaProgressRepository progressRepository;
    private final Clock clock;

    @Autowired
    public KanaLearningService(
            KanaSessionRepository sessionRepository,
            KanaProgressRepository progressRepository
    ) {
        this(sessionRepository, progressRepository, Clock.systemUTC());
    }

    KanaLearningService(
            KanaSessionRepository sessionRepository,
            KanaProgressRepository progressRepository,
            Clock clock
    ) {
        this.sessionRepository = sessionRepository;
        this.progressRepository = progressRepository;
        this.clock = clock;
    }

    @Transactional
    public CreateKanaSessionResponse recordSession(Long userId, CreateKanaSessionRequest request) {
        String sessionId = normalizeSessionId(request.sessionId());
        validateActivityDate(request.activityDate());

        Optional<KanaSession> existingOpt = sessionRepository.findById(sessionId);
        if (existingOpt.isPresent()) {
            return handleExistingSession(userId, existingOpt.get());
        }

        String lessonId = TextNormalizer.nullableTrim(request.lessonId());
        int xp = calculateXp(lessonId, request.accuracyPercent(), request.results());

        KanaSession session = new KanaSession(
                sessionId,
                userId,
                lessonId,
                request.activityDate(),
                request.accuracyPercent(),
                xp
        );

        KanaSession savedSession;
        try {
            savedSession = sessionRepository.saveAndFlush(session);
        } catch (DataIntegrityViolationException ex) {
            KanaSession raced = sessionRepository.findById(sessionId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Mã phiên học đã tồn tại"));
            return handleExistingSession(userId, raced);
        }

        List<KanaProgressResponse> updatedProgress = applySessionResults(userId, request.results());
        return new CreateKanaSessionResponse(
                savedSession.getId(),
                savedSession.getLessonId(),
                savedSession.getActivityDate(),
                savedSession.getAccuracyPercent(),
                savedSession.getXp(),
                false,
                updatedProgress
        );
    }

    @Transactional(readOnly = true)
    public LearnStateResponse getLearnState(Long userId, LocalDate todayParam) {
        LocalDate today = todayParam != null ? todayParam : LocalDate.now(clock.withZone(ZoneOffset.UTC));
        Instant now = Instant.now(clock);

        List<KanaSession> sessions = sessionRepository.findByUserId(userId);
        Map<String, int[]> lessonStats = new TreeMap<>();
        Set<LocalDate> activeDates = new HashSet<>();
        int todayXp = 0;

        for (KanaSession session : sessions) {
            activeDates.add(session.getActivityDate());
            if (today.equals(session.getActivityDate())) {
                todayXp += session.getXp();
            }
            if (session.getLessonId() != null && !session.getLessonId().isBlank()) {
                int[] stats = lessonStats.computeIfAbsent(session.getLessonId(), k -> new int[]{0, 0});
                stats[0]++;
                if (session.getAccuracyPercent() > stats[1]) {
                    stats[1] = session.getAccuracyPercent();
                }
            }
        }

        List<LessonProgressSummary> lessons = new ArrayList<>();
        for (Map.Entry<String, int[]> entry : lessonStats.entrySet()) {
            lessons.add(new LessonProgressSummary(
                    entry.getKey(),
                    entry.getValue()[0],
                    entry.getValue()[1]
            ));
        }

        int streakDays = calculateStreakDays(activeDates, today);
        int dueCount = (int) progressRepository.findByUserId(userId).stream()
                .filter(progress -> progress.getScriptType() != ScriptType.HANGUL)
                .filter(progress -> progress.isDue(now))
                .count();

        return new LearnStateResponse(lessons, streakDays, todayXp, dueCount);
    }

    private CreateKanaSessionResponse handleExistingSession(Long userId, KanaSession existing) {
        if (!existing.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã phiên học đã tồn tại");
        }
        return new CreateKanaSessionResponse(
                existing.getId(),
                existing.getLessonId(),
                existing.getActivityDate(),
                existing.getAccuracyPercent(),
                existing.getXp(),
                true,
                List.of()
        );
    }

    private List<KanaProgressResponse> applySessionResults(Long userId, List<KanaResultItem> rawResults) {
        if (rawResults.isEmpty()) {
            return List.of();
        }

        Map<String, KanaResultItem> merged = new LinkedHashMap<>();
        for (KanaResultItem item : rawResults) {
            String kanaChar = TextNormalizer.normalize(item.kanaChar());
            if (kanaChar.isEmpty() || EXCLUDED_SPECIAL_CHARS.contains(kanaChar)) {
                continue;
            }
            String key = buildKey(item.scriptType(), kanaChar);
            KanaResultItem prev = merged.get(key);
            if (prev == null) {
                merged.put(key, new KanaResultItem(kanaChar, item.scriptType(), item.correct()));
            } else if (!item.correct()) {
                merged.put(key, new KanaResultItem(kanaChar, item.scriptType(), false));
            }
        }

        if (merged.isEmpty()) {
            return List.of();
        }

        Map<String, KanaProgress> existingMap = new HashMap<>();
        for (KanaProgress progress : progressRepository.findByUserId(userId)) {
            existingMap.put(buildKey(progress.getScriptType(), progress.getKanaChar()), progress);
        }

        Instant now = Instant.now(clock);
        List<KanaProgress> touched = new ArrayList<>();
        for (Map.Entry<String, KanaResultItem> entry : merged.entrySet()) {
            KanaResultItem item = entry.getValue();
            KanaProgress progress = existingMap.get(entry.getKey());
            if (progress == null) {
                progress = new KanaProgress(userId, item.kanaChar(), item.scriptType());
                existingMap.put(entry.getKey(), progress);
            }
            progress.recordResult(item.correct(), now);
            touched.add(progress);
        }

        return progressRepository.saveAll(touched).stream()
                .map(KanaProgressResponse::from)
                .toList();
    }

    private String normalizeSessionId(String rawSessionId) {
        String trimmed = rawSessionId == null ? "" : rawSessionId.trim().toLowerCase(Locale.ROOT);
        try {
            return UUID.fromString(trimmed).toString();
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã phiên học phải là UUID hợp lệ");
        }
    }

    private void validateActivityDate(LocalDate activityDate) {
        LocalDate utcToday = LocalDate.now(clock.withZone(ZoneOffset.UTC));
        long daysDiff = Math.abs(ChronoUnit.DAYS.between(utcToday, activityDate));
        if (daysDiff > 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày học không hợp lệ");
        }
    }

    private int calculateXp(String lessonId, int accuracyPercent, List<KanaResultItem> results) {
        if (lessonId == null) {
            return BASE_XP;
        }
        boolean noWrongItems = results.stream().allMatch(KanaResultItem::correct);
        if (accuracyPercent == 100 && noWrongItems) {
            return BASE_XP + PERFECT_BONUS_XP;
        }
        return BASE_XP;
    }

    private int calculateStreakDays(Set<LocalDate> activeDates, LocalDate today) {
        if (activeDates.isEmpty()) {
            return 0;
        }
        LocalDate cursor = activeDates.contains(today) ? today : today.minusDays(1);
        int streak = 0;
        while (activeDates.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    private String buildKey(ScriptType scriptType, String kanaChar) {
        return scriptType.name() + ":" + kanaChar;
    }
}
