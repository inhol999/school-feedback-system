const test = require('node:test');
const assert = require('node:assert/strict');
const {
    CATEGORY_DEPARTMENT_NAMES,
    departmentNameForCategory
} = require('../lib/categoryRouting');
const { ownsFeedback } = require('../lib/feedbackAccess');
const { createDepartmentSubmissionEmail } = require('../lib/mailer');

test('every configured category has an existing department routing', () => {
    assert.deepEqual(CATEGORY_DEPARTMENT_NAMES, {
        Academic: 'Academic Department',
        Facilities: 'Facilities Department',
        'Internet and Technology': 'IT Department',
        Teaching: 'Academic Department',
        'Student Services': 'Student Services',
        Other: 'Administration'
    });
    assert.equal(departmentNameForCategory('Unknown'), null);
});

test('department submission email excludes anonymous submitter identity', () => {
    const message = createDepartmentSubmissionEmail({
        reference_code: 'AABBCCDDEEFF00112233445566778899',
        category_name: 'Academic',
        department_name: 'Academic Department',
        feedback_type: 'Concern',
        subject: 'Anonymous concern',
        description: 'Please review this issue.',
        created_at: new Date('2026-12-04T04:00:00.000Z'),
        is_anonymous: 1,
        submitter_name: 'Private Submitter',
        submitter_email: 'private@example.com'
    });

    for (const body of [message.text, message.html]) {
        assert.match(body, /AABB-CCDD-EEFF-0011-2233-4455-6677-8899/);
        assert.match(body, /Academic/);
        assert.doesNotMatch(body, /Private Submitter|private@example\.com/);
    }
});

test('department access is limited to the assigned department while administrators see all', () => {
    const feedback = { assigned_department_id: 3 };

    assert.equal(ownsFeedback({ role: 'department_head', department_id: 3 }, feedback), true);
    assert.equal(ownsFeedback({ role: 'department_head', department_id: 2 }, feedback), false);
    assert.equal(ownsFeedback({ role: 'admin', department_id: null }, feedback), true);
    assert.equal(ownsFeedback({ role: 'institutional_management', department_id: null }, feedback), true);
});
