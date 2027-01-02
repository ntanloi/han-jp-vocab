package com.vocab.hanjp.progress;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "kana_sessions")
public class KanaSession {

    @Id
    @Column(name = "id", nullable = false, length = 36)
    private String id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "lesson_id", length = 40)
    private String lessonId;

    @Column(name = "activity_date", nullable = false)
    private LocalDate activityDate;

    @Column(name = "accuracy_percent", nullable = false)
    private int accuracyPercent;

    @Column(name = "xp", nullable = false)
    private int xp;

    @Column(name = "completed_at", nullable = false, updatable = false)
    private Instant completedAt;

    protected KanaSession() {
    }

    public KanaSession(
            String id,
            Long userId,
            String lessonId,
            LocalDate activityDate,
            int accuracyPercent,
            int xp
    ) {
        this.id = id;
        this.userId = userId;
        this.lessonId = lessonId;
        this.activityDate = activityDate;
        this.accuracyPercent = accuracyPercent;
        this.xp = xp;
    }

    @PrePersist
    void onCreate() {
        if (this.completedAt == null) {
            this.completedAt = Instant.now();
        }
    }

    public String getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getLessonId() {
        return lessonId;
    }

    public LocalDate getActivityDate() {
        return activityDate;
    }

    public int getAccuracyPercent() {
        return accuracyPercent;
    }

    public int getXp() {
        return xp;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }
}
