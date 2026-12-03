const test = require('node:test');
const assert = require('node:assert/strict');
const {
    isValidEmailAddress,
    isCspcInstitutionalEmail
} = require('../lib/emailValidation');

test('account registration accepts only valid CSPC institutional email addresses', () => {
    assert.equal(isCspcInstitutionalEmail('student@my.cspc.edu.ph'), true);
    assert.equal(isCspcInstitutionalEmail('STUDENT@MY.CSPC.EDU.PH'), true);
    assert.equal(isCspcInstitutionalEmail('student@gmail.com'), false);
    assert.equal(isCspcInstitutionalEmail('student@yahoo.com'), false);
    assert.equal(isCspcInstitutionalEmail('student@outlook.com'), false);
    assert.equal(isCspcInstitutionalEmail('student@my.cspc.edu.ph.example.com'), false);
});

test('anonymous feedback accepts valid email addresses from any provider', () => {
    for (const email of [
        'student@gmail.com',
        'student@yahoo.com',
        'student@outlook.com',
        'student@my.cspc.edu.ph',
        'student@school.example'
    ]) {
        assert.equal(isValidEmailAddress(email), true, email);
    }

    assert.equal(isValidEmailAddress(''), false);
    assert.equal(isValidEmailAddress('not-an-email'), false);
    assert.equal(isValidEmailAddress('student @gmail.com'), false);
});
