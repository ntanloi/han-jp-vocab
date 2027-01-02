package com.vocab.hanjp.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class KanaLearningServiceTest {

    private static final Instant FIXED_NOW = Instant.parse("2027-01-02T04:00:00Z");
    private static final LocalDate TODAY = LocalDate.of(2027, 1, 2);

    @Mock
    private KanaSessionRepository sessionRepository;

    @Mock
    private KanaProgressRepository progressRepository;

    private KanaLearningService service;

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(FIXED_NOW, ZoneOffset.UTC);
        service = new KanaLearningService(sessionRepository, progressRepository, clock);
    }

    @Test
    void recordSessionAwardsPerfectXpAndSkipsSpecialChars() {
        String uuid = "11111111-1111-1111-1111-111111111111";
        when(sessionRepository.findById(uuid)).thenReturn(Optional.empty());
        when(sessionRepository.saveAndFlush(any(KanaSession.class))).thenAnswer(inv -> inv.getArgument(0));
        when(progressRepository.findByUserId(1L)).thenReturn(List.of());
        when(progressRepository.saveAll(anyCollection())).thenAnswer(inv -> List.copyOf(inv.getArgument(0)));

        CreateKanaSessionRequest request = new CreateKanaSessionRequest(
                uuid,
                "hira-basic-A-1",
                TODAY,
                100,
                List.of(
                        new KanaResultItem("あ", ScriptType.HIRAGANA, true),
                        new KanaResultItem("っ", ScriptType.HIRAGANA, true),
                        new KanaResultItem("ー", ScriptType.KATAKANA, true)
                )
        );

        CreateKanaSessionResponse response = service.recordSession(1L, request);

        assertThat(response.duplicate()).isFalse();
        assertThat(response.xp()).isEqualTo(15);
        assertThat(response.updatedProgress()).hasSize(1);
        assertThat(response.updatedProgress().get(0).kanaChar()).isEqualTo("あ");
        assertThat(response.updatedProgress().get(0).strength()).isEqualTo(1);
        assertThat(response.updatedProgress().get(0).nextReviewAt()).isEqualTo(FIXED_NOW.plus(Duration.ofHours(4)));
    }

    @Test
    void recordSessionIsIdempotentForDuplicateSessionId() {
        String uuid = "22222222-2222-2222-2222-222222222222";
        KanaSession existing = new KanaSession(uuid, 1L, "hira-basic-A-1", TODAY, 90, 10);
        when(sessionRepository.findById(uuid)).thenReturn(Optional.of(existing));

        CreateKanaSessionRequest request = new CreateKanaSessionRequest(
                uuid,
                "hira-basic-A-1",
                TODAY,
                100,
                List.of(new KanaResultItem("あ", ScriptType.HIRAGANA, true))
        );

        CreateKanaSessionResponse response = service.recordSession(1L, request);

        assertThat(response.duplicate()).isTrue();
        assertThat(response.xp()).isEqualTo(10);
        assertThat(response.updatedProgress()).isEmpty();
        verify(sessionRepository, never()).saveAndFlush(any());
        verify(progressRepository, never()).saveAll(anyCollection());
    }

    @Test
    void recordSessionRejectsDateOutsideOneDayOfUtc() {
        CreateKanaSessionRequest request = new CreateKanaSessionRequest(
                "33333333-3333-3333-3333-333333333333",
                "hira-basic-A-1",
                TODAY.plusDays(2),
                100,
                List.of()
        );

        assertThatThrownBy(() -> service.recordSession(1L, request))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void getLearnStateComputesStreakFromYesterdayWhenTodayEmptyAndResetsOnGap() {
        KanaSession y1 = new KanaSession("a", 1L, "hira-basic-A-1", TODAY.minusDays(1), 80, 10);
        KanaSession y2 = new KanaSession("b", 1L, "hira-basic-A-1", TODAY.minusDays(2), 100, 15);
        when(sessionRepository.findByUserId(1L)).thenReturn(List.of(y1, y2));

        KanaProgress due = new KanaProgress(1L, "あ", ScriptType.HIRAGANA);
        ReflectionTestUtils.setField(due, "nextReviewAt", FIXED_NOW.minus(Duration.ofMinutes(5)));
        KanaProgress notDue = new KanaProgress(1L, "い", ScriptType.HIRAGANA);
        ReflectionTestUtils.setField(notDue, "nextReviewAt", FIXED_NOW.plus(Duration.ofHours(2)));
        KanaProgress hangul = new KanaProgress(1L, "ㅏ", ScriptType.HANGUL);
        when(progressRepository.findByUserId(1L)).thenReturn(List.of(due, notDue, hangul));

        LearnStateResponse state = service.getLearnState(1L, TODAY);
        assertThat(state.streakDays()).isEqualTo(2);
        assertThat(state.todayXp()).isZero();
        assertThat(state.dueCount()).isEqualTo(1);
        assertThat(state.lessons()).containsExactly(new LessonProgressSummary("hira-basic-A-1", 2, 100));

        // Gap on yesterday & today -> streak resets to 0
        when(sessionRepository.findByUserId(1L)).thenReturn(List.of(y2));
        LearnStateResponse broken = service.getLearnState(1L, TODAY);
        assertThat(broken.streakDays()).isZero();
    }

    @Test
    void recordSessionGivesTenXpForReviewAndHandlesWrongStrengthPenalty() {
        String uuid = "44444444-4444-4444-4444-444444444444";
        KanaProgress learned = new KanaProgress(1L, "か", ScriptType.HIRAGANA);
        ReflectionTestUtils.setField(learned, "strength", 3);
        ReflectionTestUtils.setField(learned, "masteryLevel", 3);
        ReflectionTestUtils.setField(learned, "nextReviewAt", FIXED_NOW.minus(Duration.ofHours(1)));

        when(sessionRepository.findById(uuid)).thenReturn(Optional.empty());
        when(sessionRepository.saveAndFlush(any(KanaSession.class))).thenAnswer(inv -> inv.getArgument(0));
        when(progressRepository.findByUserId(1L)).thenReturn(List.of(learned));
        when(progressRepository.saveAll(anyCollection())).thenAnswer(inv -> List.copyOf(inv.getArgument(0)));

        CreateKanaSessionRequest request = new CreateKanaSessionRequest(
                uuid,
                null,
                TODAY,
                100,
                List.of(
                        new KanaResultItem("か", ScriptType.HIRAGANA, true),
                        new KanaResultItem("か", ScriptType.HIRAGANA, false)
                )
        );

        CreateKanaSessionResponse response = service.recordSession(1L, request);

        assertThat(response.xp()).isEqualTo(10);
        assertThat(response.updatedProgress()).hasSize(1);
        assertThat(response.updatedProgress().get(0).strength()).isEqualTo(1);
        assertThat(response.updatedProgress().get(0).masteryLevel()).isEqualTo(1);
        assertThat(response.updatedProgress().get(0).nextReviewAt()).isEqualTo(FIXED_NOW);
    }
}
