package com.vocab.hanjp.progress;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "kana_progress")
public class KanaProgress {

    private static final int MAX_MASTERY_LEVEL = 3;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "kana_char", nullable = false, length = 16)
    private String kanaChar;

    @Enumerated(EnumType.STRING)
    @Column(name = "script_type", nullable = false, length = 20)
    private ScriptType scriptType;

    @Column(name = "mastery_level", nullable = false)
    private int masteryLevel;

    @Column(name = "correct_count", nullable = false)
    private int correctCount;

    @Column(name = "wrong_count", nullable = false)
    private int wrongCount;

    @Column(name = "last_practiced_at")
    private Instant lastPracticedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected KanaProgress() {
    }

    public KanaProgress(Long userId, String kanaChar, ScriptType scriptType) {
        this.userId = userId;
        this.kanaChar = kanaChar;
        this.scriptType = scriptType;
        this.masteryLevel = 0;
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

    public void recordResult(boolean correct, Instant practicedAt) {
        if (correct) {
            this.correctCount++;
            this.masteryLevel = Math.min(MAX_MASTERY_LEVEL, this.masteryLevel + 1);
        } else {
            this.wrongCount++;
            this.masteryLevel = Math.max(0, this.masteryLevel - 1);
        }
        this.lastPracticedAt = practicedAt;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getKanaChar() {
        return kanaChar;
    }

    public ScriptType getScriptType() {
        return scriptType;
    }

    public int getMasteryLevel() {
        return masteryLevel;
    }

    public int getCorrectCount() {
        return correctCount;
    }

    public int getWrongCount() {
        return wrongCount;
    }

    public Instant getLastPracticedAt() {
        return lastPracticedAt;
    }
}
