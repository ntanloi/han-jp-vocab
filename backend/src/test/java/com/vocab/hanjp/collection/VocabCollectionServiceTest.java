package com.vocab.hanjp.collection;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import com.vocab.hanjp.word.WordRepository;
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
class VocabCollectionServiceTest {

    @Mock
    private VocabCollectionRepository collectionRepository;

    @Mock
    private WordRepository wordRepository;

    private VocabCollectionService service;

    @BeforeEach
    void setUp() {
        service = new VocabCollectionService(collectionRepository, wordRepository);
    }

    @Test
    void listComputesUnlockFlagsAndFiltersVietnameseQuery() {
        VocabCollection locked = new VocabCollection(1L, "Bài 1 Chào hỏi", Language.JA, CollectionType.LESSON, null);
        ReflectionTestUtils.setField(locked, "id", 10L);
        VocabCollection unlocked = new VocabCollection(1L, "Chủ đề Ẩm thực", Language.KO, CollectionType.TOPIC, "Món ăn");
        ReflectionTestUtils.setField(unlocked, "id", 20L);

        when(collectionRepository.findByUserIdOrderByUpdatedAtDescIdDesc(1L))
                .thenReturn(List.of(locked, unlocked));
        when(wordRepository.countStatsByCollectionIds(List.of(10L, 20L)))
                .thenReturn(List.of(
                        new Object[]{10L, 2L, 2L},
                        new Object[]{20L, 4L, 3L}
                ));

        List<CollectionResponse> all = service.list(1L, null, null);
        assertThat(all).hasSize(2);
        assertThat(all.get(0).practiceUnlocked()).isFalse();
        assertThat(all.get(0).wordsNeeded()).isEqualTo(2);
        assertThat(all.get(1).practiceUnlocked()).isTrue();
        assertThat(all.get(1).multipleChoiceUnlocked()).isFalse();
        assertThat(all.get(1).wordsNeeded()).isEqualTo(0);

        when(wordRepository.countStatsByCollectionIds(List.of(20L)))
                .thenReturn(List.<Object[]>of(new Object[]{20L, 4L, 4L}));
        List<CollectionResponse> filtered = service.list(1L, null, "ẩm thực");
        assertThat(filtered).hasSize(1);
        assertThat(filtered.get(0).id()).isEqualTo(20L);
        assertThat(filtered.get(0).multipleChoiceUnlocked()).isTrue();
    }

    @Test
    void getRejectsCollectionOwnedByAnotherUser() {
        when(collectionRepository.findByIdAndUserId(99L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(1L, 99L))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }
}
