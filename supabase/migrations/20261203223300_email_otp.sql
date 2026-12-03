ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS email_verification_attempts INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS email_verification_sent_at TIMESTAMPTZ;

UPDATE public.users
SET email_verified_at = COALESCE(created_at, CURRENT_TIMESTAMP)
WHERE role = 'user'
  AND is_active = TRUE
  AND email_verified_at IS NULL
  AND email_verification_token_hash IS NULL;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;
