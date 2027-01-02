ALTER TABLE kana_progress ADD COLUMN strength INT NOT NULL DEFAULT 0;
ALTER TABLE kana_progress ADD COLUMN next_review_at TIMESTAMP NULL;
UPDATE kana_progress SET strength = mastery_level, updated_at = updated_at;

CREATE TABLE kana_sessions (
    id VARCHAR(36) NOT NULL,
    user_id BIGINT NOT NULL,
    lesson_id VARCHAR(40) NULL,
    activity_date DATE NOT NULL,
    accuracy_percent INT NOT NULL,
    xp INT NOT NULL,
    completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_kana_sessions_user_date (user_id, activity_date),
    CONSTRAINT fk_kana_sessions_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
