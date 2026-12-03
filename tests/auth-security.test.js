const test = require('node:test');
const assert = require('node:assert/strict');
const {
    EMAIL_CODE_MAX_ATTEMPTS,
    EMAIL_CODE_TTL_MINUTES,
    LOGIN_LOCKED_MESSAGE,
    LOGIN_LOCKOUT_MINUTES,
    MAX_FAILED_LOGIN_ATTEMPTS,
    createEmailVerificationCode,
    emailVerificationCodeMatches,
    hashEmailVerificationCode,
    nextFailedLoginState
} = require('../lib/authSecurity');

test('verification codes are six digits and are stored as keyed hashes', () => {
    const email = 'student@my.cspc.edu.ph';
    const code = createEmailVerificationCode();
    const hash = hashEmailVerificationCode(email, code, 'test-session-secret');

    assert.match(code, /^\d{6}$/);
    assert.match(hash, /^[a-f0-9]{64}$/);
    assert.notEqual(hash, code);
    assert.equal(emailVerificationCodeMatches(
        email,
        code,
        hash,
        'test-session-secret'
    ), true);
    assert.equal(emailVerificationCodeMatches(
        email,
        '000000',
        hash,
        'test-session-secret'
    ), false);
    assert.equal(emailVerificationCodeMatches(
        email,
        '123',
        hash,
        'test-session-secret'
    ), false);
});

test('verification codes expire in five minutes and allow a bounded number of attempts', () => {
    assert.equal(EMAIL_CODE_TTL_MINUTES, 5);
    assert.equal(EMAIL_CODE_MAX_ATTEMPTS, 5);
});

test('tenth consecutive login failure locks for ten minutes and lock expiry restarts the count', () => {
    assert.equal(MAX_FAILED_LOGIN_ATTEMPTS, 10);
    assert.equal(LOGIN_LOCKOUT_MINUTES, 10);
    assert.match(
        LOGIN_LOCKED_MESSAGE,
        /^Your account has been temporarily locked due to 10 unsuccessful login attempts\. Please try again after 10 minutes\.$/
    );

    let state = { attempts: 0, locked: false };
    for (let attempt = 1; attempt <= 9; attempt += 1) {
        state = nextFailedLoginState(state.attempts);
        assert.equal(state.attempts, attempt);
        assert.equal(state.locked, false);
    }

    state = nextFailedLoginState(state.attempts);
    assert.equal(state.attempts, 10);
    assert.equal(state.locked, true);

    assert.deepEqual(nextFailedLoginState(10, true), {
        attempts: 1,
        locked: false
    });
});
