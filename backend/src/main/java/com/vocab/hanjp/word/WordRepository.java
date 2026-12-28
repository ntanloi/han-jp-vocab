package com.vocab.hanjp.word;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WordRepository extends JpaRepository<Word, Long> {

    List<Word> findByCollectionIdOrderByCreatedAtDescIdDesc(Long collectionId);

    List<Word> findByCollectionId(Long collectionId);

    @Query("""
            SELECT w.collectionId, COUNT(w), COUNT(DISTINCT w.meaning)
            FROM Word w
            WHERE w.collectionId IN :collectionIds
            GROUP BY w.collectionId
            """)
    List<Object[]> countStatsByCollectionIds(@Param("collectionIds") Collection<Long> collectionIds);
}
