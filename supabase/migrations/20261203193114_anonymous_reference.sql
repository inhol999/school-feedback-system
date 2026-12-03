ALTER TABLE public.feedback
    ADD COLUMN IF NOT EXISTS anonymous_reference_code VARCHAR(32);

UPDATE public.feedback
SET anonymous_reference_code = UPPER(REPLACE(gen_random_uuid()::text, '-', ''))
WHERE is_anonymous = 1
  AND anonymous_reference_code IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS feedback_anonymous_reference_code_idx
    ON public.feedback (anonymous_reference_code)
    WHERE anonymous_reference_code IS NOT NULL;
