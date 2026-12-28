package com.vocab.hanjp.practice;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WordProgressRepository extends JpaRepository<WordProgress, Long> {

    List<WordProgress> findByUserIdAndWordIdIn(Long userId, Collection<Long> wordIds);

    List<WordProgress> findByUserId(Long userId);
}
