package com.vocab.hanjp.progress;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface KanaSessionRepository extends JpaRepository<KanaSession, String> {

    List<KanaSession> findByUserId(Long userId);
}
