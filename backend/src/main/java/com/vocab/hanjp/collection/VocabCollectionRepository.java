package com.vocab.hanjp.collection;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VocabCollectionRepository extends JpaRepository<VocabCollection, Long> {

    List<VocabCollection> findByUserIdOrderByUpdatedAtDescIdDesc(Long userId);

    List<VocabCollection> findByUserIdAndLanguageOrderByUpdatedAtDescIdDesc(Long userId, Language language);

    Optional<VocabCollection> findByIdAndUserId(Long id, Long userId);
}
