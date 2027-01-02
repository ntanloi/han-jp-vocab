package com.vocab.hanjp.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class KanaProgressServiceTest {

    @Mock
    private KanaProgressRepository repository;

    private KanaProgressService service;

    @BeforeEach
    void setUp() {
        service = new KanaProgressService(repository);
    }

    @Test
    void saveResultsAppliesSrsRulesToKanaAndKeepsHangulUnchanged() {
        Instant futureReview = Instant.now().plus(Duration.ofHours(3));
        KanaProgress notDueKana = new KanaProgress(1L, "あ", ScriptType.HIRAGANA);
        ReflectionTestUtils.setField(notDueKana, "strength", 2);
        ReflectionTestUtils.setField(notDueKana, "masteryLevel", 2);
        ReflectionTestUtils.setField(notDueKana, "nextReviewAt", futureReview);

        KanaProgress dueKana = new KanaProgress(1L, "い", ScriptType.HIRAGANA);
        ReflectionTestUtils.setField(dueKana, "strength", 3);
        ReflectionTestUtils.setField(dueKana, "masteryLevel", 3);
        ReflectionTestUtils.setField(dueKana, "nextReviewAt", Instant.now().minus(Duration.ofHours(1)));

        KanaProgress wrongKana = new KanaProgress(1L, "う", ScriptType.KATAKANA);
        ReflectionTestUtils.setField(wrongKana, "strength", 4);
        ReflectionTestUtils.setField(wrongKana, "masteryLevel", 3);
        ReflectionTestUtils.setField(wrongKana, "nextReviewAt", futureReview);

        KanaProgress hangul = new KanaProgress(1L, "ㅏ", ScriptType.HANGUL);
        hangul.recordResult(true, Instant.now());

        when(repository.findByUserId(1L)).thenReturn(List.of(notDueKana, dueKana, wrongKana, hangul));
        when(repository.saveAll(anyCollection())).thenAnswer(inv -> List.copyOf(inv.getArgument(0)));

        SaveKanaResultsRequest request = new SaveKanaResultsRequest(List.of(
                new KanaResultItem("あ", ScriptType.HIRAGANA, true),
                new KanaResultItem("い", ScriptType.HIRAGANA, true),
                new KanaResultItem("う", ScriptType.KATAKANA, false),
                new KanaResultItem("ㅏ", ScriptType.HANGUL, true)
        ));

        List<KanaProgressResponse> updated = service.saveResults(1L, request);

        KanaProgressResponse a = updated.stream()
                .filter(i -> i.kanaChar().equals("あ")).findFirst().orElseThrow();
        assertThat(a.strength()).isEqualTo(2);
        assertThat(a.masteryLevel()).isEqualTo(2);
        assertThat(a.correctCount()).isEqualTo(1);
        assertThat(a.nextReviewAt()).isEqualTo(futureReview);

        KanaProgressResponse iChar = updated.stream()
                .filter(i -> i.kanaChar().equals("い")).findFirst().orElseThrow();
        assertThat(iChar.strength()).isEqualTo(4);
        assertThat(iChar.masteryLevel()).isEqualTo(3);
        assertThat(iChar.nextReviewAt()).isAfter(Instant.now().plus(Duration.ofDays(6)));

        KanaProgressResponse uChar = updated.stream()
                .filter(i -> i.kanaChar().equals("う")).findFirst().orElseThrow();
        assertThat(uChar.strength()).isEqualTo(2);
        assertThat(uChar.masteryLevel()).isEqualTo(2);
        assertThat(uChar.wrongCount()).isEqualTo(1);
        assertThat(uChar.nextReviewAt()).isBeforeOrEqualTo(Instant.now());

        KanaProgressResponse hangulResp = updated.stream()
                .filter(i -> i.kanaChar().equals("ㅏ")).findFirst().orElseThrow();
        assertThat(hangulResp.masteryLevel()).isEqualTo(2);
        assertThat(hangulResp.strength()).isZero();
        assertThat(hangulResp.nextReviewAt()).isNull();
    }
}
