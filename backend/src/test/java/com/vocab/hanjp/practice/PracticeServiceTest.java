package com.vocab.hanjp.practice;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vocab.hanjp.collection.CollectionType;
import com.vocab.hanjp.collection.Language;
import com.vocab.hanjp.collection.VocabCollection;
import com.vocab.hanjp.collection.VocabCollectionService;
import com.vocab.hanjp.word.Word;
import com.vocab.hanjp.word.WordRepository;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class PracticeServiceTest {

    @Mock
    private QuizAttemptRepository attemptRepository;

    @Mock
    private WordProgressRepository wordProgressRepository;

    @Mock
    private VocabCollectionService collectionService;

    @Mock
    private WordRepository wordRepository;

    private PracticeService practiceService;

    @BeforeEach
    void setUp() {
        practiceService = new PracticeService(
                attemptRepository,
                wordProgressRepository,
                collectionService,
                wordRepository,
                new ObjectMapper()
        );
    }

    private Word word(long id, String term, String meaning) {
        Word w = new Word(10L, term, null, meaning, null, null);
        ReflectionTestUtils.setField(w, "id", id);
        return w;
    }

    @Test
    void rejectsMultipleChoiceWhenFewerThanFourWordsOrDistinctMeanings() {
        VocabCollection collection = new VocabCollection(1L, "Bài 1", Language.JA, CollectionType.LESSON, null);
        when(collectionService.requireOwnedEntity(1L, 10L)).thenReturn(collection);
        when(wordRepository.findByCollectionId(10L)).thenReturn(List.of(
                word(1, "学生", "học sinh"),
                word(2, "生徒", "học sinh"),
                word(3, "先生", "giáo viên"),
                word(4, "学校", "trường học")
        ));

        CreateAttemptRequest request = new CreateAttemptRequest(
                10L, QuizType.MULTIPLE_CHOICE, 3, 4, 25, List.of(1L, 3L, 4L), List.of(2L)
        );

        assertThatThrownBy(() -> practiceService.recordAttempt(1L, request))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(rse.getReason()).contains("4 nghĩa khác nhau");
                });
    }

    @Test
    void allowsFlashcardWithFewerThanFourWordsAndUpdatesProgress() {
        VocabCollection collection = new VocabCollection(1L, "Bài 1", Language.JA, CollectionType.LESSON, null);
        when(collectionService.requireOwnedEntity(1L, 10L)).thenReturn(collection);
        when(wordRepository.findByCollectionId(10L)).thenReturn(List.of(
                word(1, "学生", "học sinh"),
                word(2, "先生", "giáo viên")
        ));
        when(attemptRepository.save(any(QuizAttempt.class))).thenAnswer(inv -> {
            QuizAttempt a = inv.getArgument(0);
            ReflectionTestUtils.setField(a, "id", 50L);
            ReflectionTestUtils.setField(a, "completedAt", Instant.parse("2026-12-27T05:00:00Z"));
            return a;
        });
        when(wordProgressRepository.findByUserIdAndWordIdIn(any(), any())).thenReturn(List.of());

        CreateAttemptRequest request = new CreateAttemptRequest(
                10L, QuizType.FLASHCARD, 1, 2, 18, List.of(1L, 999L), List.of(2L)
        );

        AttemptResponse response = practiceService.recordAttempt(1L, request);

        assertThat(response.id()).isEqualTo(50L);
        assertThat(response.wrongWordIds()).containsExactly(2L);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<WordProgress>> captor = ArgumentCaptor.forClass(List.class);
        verify(wordProgressRepository).saveAll(captor.capture());
        assertThat(captor.getValue()).hasSize(2);
        assertThat(captor.getValue().stream().filter(p -> p.getWordId() == 1L).findFirst().orElseThrow().getCorrectCount())
                .isEqualTo(1);
        assertThat(captor.getValue().stream().filter(p -> p.getWordId() == 2L).findFirst().orElseThrow().getWrongCount())
                .isEqualTo(1);
    }

    @Test
    void rejectsScoreGreaterThanTotalQuestions() {
        CreateAttemptRequest request = new CreateAttemptRequest(
                10L, QuizType.FLASHCARD, 5, 4, 10, List.of(), List.of()
        );

        assertThatThrownBy(() -> practiceService.recordAttempt(1L, request))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void recordsMatchingWhenCollectionHasFourWordsEvenIfRetryingTwoWrongWords() {
        VocabCollection collection = new VocabCollection(1L, "Bài 1", Language.KO, CollectionType.LESSON, null);
        when(collectionService.requireOwnedEntity(1L, 10L)).thenReturn(collection);
        when(wordRepository.findByCollectionId(10L)).thenReturn(List.of(
                word(1, "학생", "học sinh"),
                word(2, "선생님", "giáo viên"),
                word(3, "학교", "trường học"),
                word(4, "책", "sách")
        ));
        when(attemptRepository.save(any(QuizAttempt.class))).thenAnswer(inv -> inv.getArgument(0));
        when(wordProgressRepository.findByUserIdAndWordIdIn(any(), any())).thenReturn(List.of());
        when(wordProgressRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        CreateAttemptRequest retryRequest = new CreateAttemptRequest(
                10L, QuizType.MATCHING, 2, 2, 12, List.of(1L, 2L), List.of()
        );

        AttemptResponse response = practiceService.recordAttempt(1L, retryRequest);
        assertThat(response.score()).isEqualTo(2);
        assertThat(response.totalQuestions()).isEqualTo(2);
    }
}
