package com.vocab.hanjp.progress;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface KanaProgressRepository extends JpaRepository<KanaProgress, Long> {

    List<KanaProgress> findByUserId(Long userId);

    List<KanaProgress> findByUserIdAndScriptType(Long userId, ScriptType scriptType);
}
