const crypto = require('crypto');

const EMAIL_CODE_LENGTH = 6;
const EMAIL_CODE_TTL_MINUTES = 5;
const EMAIL_CODE_RESEND_SECONDS = 60;
const EMAIL_CODE_MAX_ATTEMPTS = 5;
const MAX_FAILED_LOGIN_ATTEMPTS = 10;
const LOGIN_LOCKOUT_MINUTES = 10;
const LOGIN_LOCKED_MESSAGE =
    'Your account has been temporarily locked due to 10 unsuccessful login attempts. Please try again after 10 minutes.';

function nextFailedLoginState(previousAttempts, previousLockExpired = false) {
    const attempts = (previousLockExpired ? 0 : Number(previousAttempts) || 0) + 1;
    return {
        attempts,
        locked: attempts >= MAX_FAILED_LOGIN_ATTEMPTS
    };
}

function createEmailVerificationCode() {
    return crypto.randomInt(0, 10 ** EMAIL_CODE_LENGTH)
        .toString()
        .padStart(EMAIL_CODE_LENGTH, '0');
}

function hashEmailVerificationCode(email, code, secret = process.env.SESSION_SECRET) {
    if (!secret) {
        throw new Error('SESSION_SECRET is required to hash email verification codes.');
    }

    return crypto.createHmac('sha256', secret)
        .update(`${String(email).trim().toLowerCase()}:${code}`)
        .digest('hex');
}

function emailVerificationCodeMatches(email, code, storedHash, secret) {
    if (!/^\d{6}$/.test(String(code)) || !/^[a-f0-9]{64}$/i.test(String(storedHash || ''))) {
        return false;
    }

    const expected = Buffer.from(
        hashEmailVerificationCode(email, code, secret),
        'hex'
    );
    const actual = Buffer.from(storedHash, 'hex');
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

module.exports = {
    EMAIL_CODE_LENGTH,
    EMAIL_CODE_TTL_MINUTES,
    EMAIL_CODE_RESEND_SECONDS,
    EMAIL_CODE_MAX_ATTEMPTS,
    MAX_FAILED_LOGIN_ATTEMPTS,
    LOGIN_LOCKOUT_MINUTES,
    LOGIN_LOCKED_MESSAGE,
    nextFailedLoginState,
    createEmailVerificationCode,
    hashEmailVerificationCode,
    emailVerificationCodeMatches
};
