package com.vocab.hanjp.word;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "words")
public class Word {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "collection_id", nullable = false)
    private Long collectionId;

    @Column(nullable = false, length = 200)
    private String term;

    @Column(length = 200)
    private String reading;

    @Column(nullable = false, length = 500)
    private String meaning;

    @Column(name = "example_sentence", columnDefinition = "TEXT")
    private String exampleSentence;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Word() {
    }

    public Word(
            Long collectionId,
            String term,
            String reading,
            String meaning,
            String exampleSentence,
            String note
    ) {
        this.collectionId = collectionId;
        this.term = term;
        this.reading = reading;
        this.meaning = meaning;
        this.exampleSentence = exampleSentence;
        this.note = note;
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

    public void update(
            String term,
            String reading,
            String meaning,
            String exampleSentence,
            String note
    ) {
        this.term = term;
        this.reading = reading;
        this.meaning = meaning;
        this.exampleSentence = exampleSentence;
        this.note = note;
        this.updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getCollectionId() {
        return collectionId;
    }

    public String getTerm() {
        return term;
    }

    public String getReading() {
        return reading;
    }

    public String getMeaning() {
        return meaning;
    }

    public String getExampleSentence() {
        return exampleSentence;
    }

    public String getNote() {
        return note;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
