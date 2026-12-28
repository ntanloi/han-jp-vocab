package com.vocab.hanjp.word;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.when;

import com.vocab.hanjp.collection.CollectionType;
import com.vocab.hanjp.collection.Language;
import com.vocab.hanjp.collection.VocabCollection;
import com.vocab.hanjp.collection.VocabCollectionRepository;
import com.vocab.hanjp.collection.VocabCollectionService;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class WordServiceTest {

    @Mock
    private WordRepository wordRepository;

    @Mock
    private VocabCollectionService collectionService;

    @Mock
    private VocabCollectionRepository collectionRepository;

    private WordService wordService;

    @BeforeEach
    void setUp() {
        wordService = new WordService(wordRepository, collectionService, collectionRepository);
    }

    @Test
    void createSingleFlagsDuplicateTermWithoutBlocking() {
        VocabCollection collection = new VocabCollection(1L, "Bài 1", Language.JA, CollectionType.LESSON, null);
        ReflectionTestUtils.setField(collection, "id", 10L);
        Word existing = new Word(10L, "学生", "がくせい", "học sinh", null, null);
        ReflectionTestUtils.setField(existing, "id", 100L);

        when(collectionService.requireOwnedEntity(1L, 10L)).thenReturn(collection);
        when(wordRepository.findByCollectionId(10L)).thenReturn(List.of(existing));
        when(wordRepository.save(any(Word.class))).thenAnswer(inv -> {
            Word w = inv.getArgument(0);
            ReflectionTestUtils.setField(w, "id", 101L);
            return w;
        });

        WordResponse response = wordService.createSingle(
                1L,
                10L,
                new WordRequest(" 学生 ", "がくせい", "học sinh", null, null)
        );

        assertThat(response.id()).isEqualTo(101L);
        assertThat(response.term()).isEqualTo("学生");
        assertThat(response.duplicate()).isTrue();
    }

    @Test
    void createBatchSkipsExistingAndInBatchDuplicatesWhenEnabled() {
        VocabCollection collection = new VocabCollection(1L, "Bài 1", Language.KO, CollectionType.LESSON, null);
        ReflectionTestUtils.setField(collection, "id", 10L);
        Word existing = new Word(10L, "학생", "haksaeng", "học sinh", null, null);

        when(collectionService.requireOwnedEntity(1L, 10L)).thenReturn(collection);
        when(wordRepository.findByCollectionId(10L)).thenReturn(List.of(existing));
        when(wordRepository.saveAll(anyList())).thenAnswer(inv -> {
            List<Word> words = inv.getArgument(0);
            long id = 200L;
            for (Word w : words) {
                ReflectionTestUtils.setField(w, "id", id++);
            }
            return words;
        });

        BatchCreateWordsRequest request = new BatchCreateWordsRequest(
                List.of(
                        new WordRequest("학생", "haksaeng", "học sinh", null, null),
                        new WordRequest("선생님", "seonsaengnim", "giáo viên", null, null),
                        new WordRequest("선생님", "seonsaengnim", "thầy cô", null, null),
                        new WordRequest("학교", "hakgyo", "trường học", null, null)
                ),
                true
        );

        BatchCreateWordsResponse response = wordService.createBatch(1L, 10L, request);

        assertThat(response.createdCount()).isEqualTo(2);
        assertThat(response.skippedCount()).isEqualTo(2);
        assertThat(response.duplicateTerms()).containsExactly("학생", "선생님");
    }

    @Test
    void createBatchKeepsDuplicatesWithWarningWhenSkipIsFalse() {
        VocabCollection collection = new VocabCollection(1L, "Bài 1", Language.KO, CollectionType.LESSON, null);
        ReflectionTestUtils.setField(collection, "id", 10L);

        when(collectionService.requireOwnedEntity(1L, 10L)).thenReturn(collection);
        when(wordRepository.findByCollectionId(10L)).thenReturn(List.of());
        when(wordRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        BatchCreateWordsRequest request = new BatchCreateWordsRequest(
                List.of(
                        new WordRequest("학교", null, "trường học", null, null),
                        new WordRequest("학교", null, "ngôi trường", null, null)
                ),
                false
        );

        BatchCreateWordsResponse response = wordService.createBatch(1L, 10L, request);

        assertThat(response.createdCount()).isEqualTo(2);
        assertThat(response.skippedCount()).isEqualTo(0);
        assertThat(response.created().get(0).duplicate()).isFalse();
        assertThat(response.created().get(1).duplicate()).isTrue();
    }
}
