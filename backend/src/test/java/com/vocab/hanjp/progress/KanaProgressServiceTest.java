package com.vocab.hanjp.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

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
    void saveResultsCreatesUpdatesAndCapsMasteryBetweenZeroAndThree() {
        KanaProgress existing = new KanaProgress(1L, "あ", ScriptType.HIRAGANA);
        existing.recordResult(true, java.time.Instant.now());
        existing.recordResult(true, java.time.Instant.now());

        when(repository.findByUserId(1L)).thenReturn(List.of(existing));
        when(repository.saveAll(anyCollection())).thenAnswer(inv -> List.copyOf(inv.getArgument(0)));

        SaveKanaResultsRequest request = new SaveKanaResultsRequest(List.of(
                new KanaResultItem("あ", ScriptType.HIRAGANA, true),
                new KanaResultItem("あ", ScriptType.HIRAGANA, true),
                new KanaResultItem("い", ScriptType.HIRAGANA, false),
                new KanaResultItem("ア", ScriptType.KATAKANA, true)
        ));

        List<KanaProgressResponse> updated = service.saveResults(1L, request);

        assertThat(updated).hasSize(3);
        KanaProgressResponse a = updated.stream()
                .filter(i -> i.kanaChar().equals("あ")).findFirst().orElseThrow();
        assertThat(a.masteryLevel()).isEqualTo(3);
        assertThat(a.correctCount()).isEqualTo(4);

        KanaProgressResponse iChar = updated.stream()
                .filter(i -> i.kanaChar().equals("い")).findFirst().orElseThrow();
        assertThat(iChar.masteryLevel()).isEqualTo(0);
        assertThat(iChar.wrongCount()).isEqualTo(1);

        KanaProgressResponse kataA = updated.stream()
                .filter(i -> i.kanaChar().equals("ア")).findFirst().orElseThrow();
        assertThat(kataA.scriptType()).isEqualTo(ScriptType.KATAKANA);
        assertThat(kataA.masteryLevel()).isEqualTo(1);
    }
}
