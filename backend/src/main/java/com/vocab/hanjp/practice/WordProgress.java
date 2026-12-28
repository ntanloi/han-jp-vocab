package com.vocab.hanjp.practice;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;

@Entity
@Table(name = "word_progress")
public class WordProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "word_id", nullable = false)
    private Long wordId;

    @Column(name = "correct_count", nullable = false)
    private int correctCount;

    @Column(name = "wrong_count", nullable = false)
    private int wrongCount;

    @Column(name = "next_review_at")
    private Instant nextReviewAt;

    @Column(name = "last_practiced_at")
    private Instant lastPracticedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected WordProgress() {
    }

    public WordProgress(Long userId, Long wordId) {
        this.userId = userId;
        this.wordId = wordId;
        this.correctCount = 0;
        this.wrongCount = 0;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public void recordCorrect(Instant practicedAt) {
        this.correctCount++;
        this.lastPracticedAt = practicedAt;
        this.nextReviewAt = practicedAt.plus(computeNextInterval());
    }

    public void recordWrong(Instant practicedAt) {
        this.wrongCount++;
        this.lastPracticedAt = practicedAt;
        this.nextReviewAt = practicedAt.plus(Duration.ofHours(4));
    }

    private Duration computeNextInterval() {
        int netScore = this.correctCount - this.wrongCount;
        if (netScore <= 1) {
            return Duration.ofDays(1);
        }
        if (netScore == 2) {
            return Duration.ofDays(3);
        }
        if (netScore == 3) {
            return Duration.ofDays(7);
        }
        if (netScore == 4) {
            return Duration.ofDays(14);
        }
        return Duration.ofDays(30);
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getWordId() {
        return wordId;
    }

    public int getCorrectCount() {
        return correctCount;
    }

    public int getWrongCount() {
        return wrongCount;
    }

    public Instant getNextReviewAt() {
        return nextReviewAt;
    }

    public Instant getLastPracticedAt() {
        return lastPracticedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
