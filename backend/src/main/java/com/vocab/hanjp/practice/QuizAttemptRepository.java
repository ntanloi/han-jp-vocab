package com.vocab.hanjp.practice;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {

    List<QuizAttempt> findByUserIdOrderByCompletedAtDescIdDesc(Long userId, Pageable pageable);

    List<QuizAttempt> findByUserIdAndCollectionIdOrderByCompletedAtDescIdDesc(
            Long userId,
            Long collectionId,
            Pageable pageable
    );

    long countByUserId(Long userId);
}
