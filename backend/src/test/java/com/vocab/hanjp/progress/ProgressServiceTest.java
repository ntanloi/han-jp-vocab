package com.vocab.hanjp.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vocab.hanjp.collection.CollectionType;
import com.vocab.hanjp.collection.Language;
import com.vocab.hanjp.collection.VocabCollection;
import com.vocab.hanjp.collection.VocabCollectionRepository;
import com.vocab.hanjp.practice.QuizAttempt;
import com.vocab.hanjp.practice.QuizAttemptRepository;
import com.vocab.hanjp.practice.QuizType;
import com.vocab.hanjp.practice.WordProgress;
import com.vocab.hanjp.practice.WordProgressRepository;
import com.vocab.hanjp.word.Word;
import com.vocab.hanjp.word.WordRepository;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class ProgressServiceTest {

    @Mock
    private VocabCollectionRepository collectionRepository;
    @Mock
    private WordRepository wordRepository;
    @Mock
    private WordProgressRepository wordProgressRepository;
    @Mock
    private QuizAttemptRepository attemptRepository;
    @Mock
    private KanaProgressRepository kanaProgressRepository;

    private ProgressService service;

    @BeforeEach
    void setUp() {
        service = new ProgressService(
                collectionRepository,
                wordRepository,
                wordProgressRepository,
                attemptRepository,
                kanaProgressRepository,
                new ObjectMapper()
        );
    }

    @Test
    void getOverviewAggregatesStatsSortsWrongWordsAndFiltersOwnership() {
        VocabCollection jaCol = new VocabCollection(1L, "Bài 1", Language.JA, CollectionType.LESSON, null);
        ReflectionTestUtils.setField(jaCol, "id", 10L);

        Word w1 = new Word(10L, "学生", "がくせい", "học sinh", null, null);
        ReflectionTestUtils.setField(w1, "id", 100L);
        Word w2 = new Word(10L, "先生", "せんせい", "giáo viên", null, null);
        ReflectionTestUtils.setField(w2, "id", 101L);
        Word foreignWord = new Word(999L, "비밀", null, "bí mật", null, null);
        ReflectionTestUtils.setField(foreignWord, "id", 999L);

        WordProgress p1 = new WordProgress(1L, 100L);
        Instant past = Instant.now().minusSeconds(86400 * 2);
        p1.recordCorrect(past);
        p1.recordWrong(past);

        WordProgress p2 = new WordProgress(1L, 101L);
        p2.recordWrong(past);
        p2.recordWrong(past);

        WordProgress pForeign = new WordProgress(1L, 999L);
        pForeign.recordWrong(Instant.now());

        QuizAttempt attempt = new QuizAttempt(1L, 10L, QuizType.MULTIPLE_CHOICE, 3, 4, 20, "[101]");
        ReflectionTestUtils.setField(attempt, "id", 5L);
        ReflectionTestUtils.setField(attempt, "completedAt", Instant.parse("2026-12-28T03:00:00Z"));

        KanaProgress mastered = new KanaProgress(1L, "あ", ScriptType.HIRAGANA);
        Instant t0 = Instant.now().minusSeconds(86400L * 10);
        mastered.recordResult(true, t0);
        mastered.recordResult(true, t0.plusSeconds(86400L * 2));
        mastered.recordResult(true, t0.plusSeconds(86400L * 5));

        KanaProgress hangulMastered = new KanaProgress(1L, "ㅏ", ScriptType.HANGUL);
        hangulMastered.recordResult(true, Instant.now());
        hangulMastered.recordResult(true, Instant.now());
        hangulMastered.recordResult(true, Instant.now());

        when(collectionRepository.findByUserIdOrderByUpdatedAtDescIdDesc(1L)).thenReturn(List.of(jaCol));
        when(wordRepository.countStatsByCollectionIds(anyCollection()))
                .thenReturn(List.<Object[]>of(new Object[]{10L, 4L, 4L}));
        when(wordProgressRepository.findByUserId(1L)).thenReturn(List.of(p1, p2, pForeign));
        when(wordRepository.findAllById(any())).thenReturn(List.of(w1, w2, foreignWord));
        when(attemptRepository.countByUserId(1L)).thenReturn(1L);
        when(attemptRepository.findByUserIdOrderByCompletedAtDescIdDesc(any(), any()))
                .thenReturn(List.of(attempt));
        when(kanaProgressRepository.findByUserId(1L)).thenReturn(List.of(mastered, hangulMastered));

        ProgressOverviewResponse overview = service.getOverview(1L);

        assertThat(overview.summary().totalCollections()).isEqualTo(1);
        assertThat(overview.summary().totalWords()).isEqualTo(4);
        assertThat(overview.summary().totalAttempts()).isEqualTo(1);
        assertThat(overview.summary().kanaMasteredCount()).isEqualTo(1);
        assertThat(overview.summary().kanaTotalCount()).isEqualTo(208);
        assertThat(overview.summary().hangulMasteredCount()).isEqualTo(1);
        assertThat(overview.summary().hangulTotalCount()).isEqualTo(40);
        assertThat(overview.summary().accuracyPercent()).isEqualTo(20); // 1 / 5
        assertThat(overview.summary().dueWordsCount()).isEqualTo(2);
        assertThat(overview.dueWords()).hasSize(2);
        assertThat(overview.wrongWords()).extracting(WrongWordItem::wordId)
                .containsExactly(101L, 100L);
        assertThat(overview.recentAttempts()).hasSize(1);
        assertThat(overview.recentAttempts().get(0).collectionTitle()).isEqualTo("Bài 1");
        assertThat(overview.recentAttempts().get(0).wrongCount()).isEqualTo(1);
    }

    @Test
    void saveWordReviewUpdatesOnlyOwnedWords() {
        VocabCollection jaCol = new VocabCollection(1L, "Bài 1", Language.JA, CollectionType.LESSON, null);
        ReflectionTestUtils.setField(jaCol, "id", 10L);

        Word owned = new Word(10L, "学生", "がくせい", "học sinh", null, null);
        ReflectionTestUtils.setField(owned, "id", 100L);
        Word foreign = new Word(99L, "other", null, "khác", null, null);
        ReflectionTestUtils.setField(foreign, "id", 200L);

        when(collectionRepository.findByUserIdOrderByUpdatedAtDescIdDesc(1L)).thenReturn(List.of(jaCol));
        when(wordRepository.findAllById(any())).thenReturn(List.of(owned, foreign));
        when(wordProgressRepository.findByUserIdAndWordIdIn(any(), any())).thenReturn(List.of());
        when(wordProgressRepository.saveAll(anyCollection())).thenAnswer(inv -> List.copyOf(inv.getArgument(0)));

        int updated = service.saveWordReview(
                1L,
                new SaveWordReviewRequest(List.of(
                        new ReviewWordResultItem(100L, true),
                        new ReviewWordResultItem(200L, false)
                ))
        );

        assertThat(updated).isEqualTo(1);
    }
}
