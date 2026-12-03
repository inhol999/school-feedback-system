ALTER TABLE feedback
    ADD COLUMN IF NOT EXISTS feedback_type VARCHAR(20)
        NOT NULL DEFAULT 'Feedback';
