package com.vocab.hanjp.practice;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "quiz_attempts")
public class QuizAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "collection_id", nullable = false)
    private Long collectionId;

    @Enumerated(EnumType.STRING)
    @Column(name = "quiz_type", nullable = false, length = 30)
    private QuizType quizType;

    @Column(nullable = false)
    private int score;

    @Column(name = "total_questions", nullable = false)
    private int totalQuestions;

    @Column(name = "duration_seconds", nullable = false)
    private int durationSeconds;

    @Column(name = "wrong_word_ids_json", columnDefinition = "TEXT")
    private String wrongWordIdsJson;

    @Column(name = "completed_at", nullable = false, updatable = false)
    private Instant completedAt;

    protected QuizAttempt() {
    }

    public QuizAttempt(
            Long userId,
            Long collectionId,
            QuizType quizType,
            int score,
            int totalQuestions,
            int durationSeconds,
            String wrongWordIdsJson
    ) {
        this.userId = userId;
        this.collectionId = collectionId;
        this.quizType = quizType;
        this.score = score;
        this.totalQuestions = totalQuestions;
        this.durationSeconds = durationSeconds;
        this.wrongWordIdsJson = wrongWordIdsJson;
    }

    @PrePersist
    void onCreate() {
        this.completedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getCollectionId() {
        return collectionId;
    }

    public QuizType getQuizType() {
        return quizType;
    }

    public int getScore() {
        return score;
    }

    public int getTotalQuestions() {
        return totalQuestions;
    }

    public int getDurationSeconds() {
        return durationSeconds;
    }

    public String getWrongWordIdsJson() {
        return wrongWordIdsJson;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }
}
