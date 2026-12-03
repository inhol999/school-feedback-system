DELETE FROM login_attempts
WHERE ip_address <> '*';

UPDATE login_attempts
SET attempts = 0,
    window_started_at = clock_timestamp(),
    locked_until = NULL
WHERE ip_address = '*';
