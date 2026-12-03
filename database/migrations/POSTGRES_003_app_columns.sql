ALTER TABLE feedback
    ADD COLUMN IF NOT EXISTS feedback_type VARCHAR(20) NOT NULL DEFAULT 'Feedback';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'feedback_feedback_type_check'
          AND conrelid = 'feedback'::regclass
    ) THEN
        ALTER TABLE feedback
            ADD CONSTRAINT feedback_feedback_type_check
            CHECK (feedback_type IN ('Feedback', 'Concern', 'Suggestion'));
    END IF;
END $$;

ALTER TABLE feedback_history
    ADD COLUMN IF NOT EXISTS remarks TEXT,
    ADD COLUMN IF NOT EXISTS visible_to_submitter SMALLINT NOT NULL DEFAULT 1;

ALTER TABLE feedback_assignment_history
    ADD COLUMN IF NOT EXISTS remarks TEXT;
