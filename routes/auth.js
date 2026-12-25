const express = require('express');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const router = express.Router();
const db = require('../config/db');
const { requireAdmin } = require('../middleware/auth');
const { DEPT_ROLES, ASSIGNABLE_ROLES } = require('../lib/constants');
const { roleLabel } = require('../lib/helpers');
const { isValidEmailAddress, isCspcInstitutionalEmail } = require('../lib/emailValidation');
const {
    EMAIL_CODE_MAX_ATTEMPTS,
    EMAIL_CODE_RESEND_SECONDS,
    EMAIL_CODE_TTL_MINUTES,
    createEmailVerificationCode,
    emailVerificationCodeMatches,
    hashEmailVerificationCode
} = require('../lib/authSecurity');
const { authenticateCredentials, LOGIN_LOCKED_MESSAGE } = require('../lib/loginSecurity');
const { sendEmailVerificationCode } = require('../lib/mailer');

const PRIMARY_ADMIN_ID = 1;
const CSPC_EMAIL_ERROR = 'Registration is restricted to official CSPC institutional email accounts (@my.cspc.edu.ph).';

async function getVerificationCooldown(email) {
    if (!email || !isValidEmailAddress(email)) return 0;
    const [rows] = await db.query(
        `SELECT GREATEST(
                    0,
                    CEIL(EXTRACT(EPOCH FROM (
                       email_verification_sent_at + INTERVAL '${EMAIL_CODE_RESEND_SECONDS} seconds' -
                        CURRENT_TIMESTAMP
                    )))
                )::INTEGER AS cooldown_seconds
         FROM users
         WHERE LOWER(email) = LOWER(?) AND role = 'user' AND is_active = FALSE
         LIMIT 1`,
        [email]
    );
    return Number(rows[0] && rows[0].cooldown_seconds) || 0;
}

function renderVerificationPage(res, { email = '', error = null, success = null, cooldownSeconds = 0 } = {}, status = 200) {
    return res.status(status).render('verify-email', {
        email,
        error,
        success,
        cooldownSeconds: Math.max(0, Number(cooldownSeconds) || 0),
        codeLength: 6
    });
}

function isProtectedAdmin(account) {
    return Number(account.id) === PRIMARY_ADMIN_ID;
}

function readStaffForm(body, { requirePassword = false } = {}) {
    const fullName = String(body.full_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const role = String(body.role || '');
    const departmentInput = String(body.department_id || '');
    const values = { full_name: fullName, email, role, department_id: departmentInput };

    if (!fullName || !email || (requirePassword && !password) || !role) {
        return { error: 'Complete all required fields.', values };
    }

    if (fullName.length > 150 || email.length > 150) {
        return { error: 'Name or email is too long.', values };
    }

    if (!isValidEmailAddress(email)) {
        return { error: 'Enter a valid email address.', values };
    }

    if (requirePassword && password.length < 12) {
        return { error: 'Password must contain at least 12 characters.', values };
    }

    if (!ASSIGNABLE_ROLES.includes(role)) {
        return { error: 'Select a valid staff role.', values };
    }

    let departmentId = null;

    if (departmentInput) {
        if (!/^\d+$/.test(departmentInput) || Number(departmentInput) < 1) {
            return { error: 'Select a valid department.', values };
        }
        departmentId = Number(departmentInput);
    }

    if (DEPT_ROLES.includes(role) && !departmentId) {
        return {
            error: 'This role needs a department so the person can see their inbox.',
            values
        };
    }

    return { values, fullName, email, password, role, departmentId };
}

function accountActionError(code, message) {
    return Object.assign(new Error(message), { code });
}

// Display the login page
router.get('/login', (req, res) => {
    if (req.session.user) {
        return res.redirect(req.session.user.role === 'user' ? '/user/dashboard' : '/staff/dashboard');
    }

    res.render('login', {
        error: null,
        email: '',
        lockoutSeconds: 0,
        verificationEmail: ''
    });
});

// Process the login form
router.post('/login', async (req, res) => {
    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const password = String((req.body && req.body.password) || '');

    const fail = (status, error, lockoutSeconds = 0, verificationEmail = '') =>
        res.status(status).render('login', {
            error,
            email,
            lockoutSeconds,
            verificationEmail
        });

    if (!email || !password) {
        return fail(400, 'Enter your email and password.');
    }

    const authentication = await authenticateCredentials(email, password);
    if (authentication.status === 'locked') {
        return fail(423, LOGIN_LOCKED_MESSAGE, authentication.remainingSeconds);
    }
    if (authentication.status === 'unverified') {
        return fail(
            403,
            'Verify your CSPC email address before signing in.',
            0,
            email
        );
    }
    if (authentication.status !== 'authenticated') {
        return fail(401, 'Invalid email or password.');
    }

    const account = authentication.account;

    // A fresh session after login prevents session fixation.
    req.session.regenerate((regenErr) => {
        if (regenErr) {
            console.error(regenErr);
            return fail(500, 'Could not start your session. Please try again.');
        }

        req.session.user = {
            id: account.id,
            full_name: account.full_name,
            email: account.email,
            role: account.role,
            department_id: account.department_id
        };
        req.session.csrfToken = crypto.randomBytes(24).toString('hex');

        req.session.save((saveErr) => {
            if (saveErr) {
                console.error(saveErr);
                return fail(500, 'Could not start your session. Please try again.');
            }

            res.redirect(account.role === 'user' ? '/user/dashboard' : '/staff/dashboard');
        });
    });
});

router.get('/register', (req, res) => {
    if (req.session.user) {
        return res.redirect(req.session.user.role === 'user' ? '/user/dashboard' : '/staff/dashboard');
    }
    res.render('register', { error: null, values: {} });
});

router.post('/register', async (req, res) => {
    const fullName = String((req.body && req.body.full_name) || '').trim();
    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const password = String((req.body && req.body.password) || '');
    const confirmPassword = String((req.body && req.body.confirm_password) || '');
    const values = { full_name: fullName, email };
    const fail = (error, status = 400) =>
        res.status(status).render('register', { error, values });

    if (!fullName || !email || !password || !confirmPassword) {
        return fail('Complete all required fields.');
    }
    if (fullName.length > 150 || email.length > 254) {
        return fail('Name or email is too long.');
    }
    if (!isValidEmailAddress(email)) {
        return fail('Enter a valid email address.');
    }
    if (!isCspcInstitutionalEmail(email)) {
        return fail(CSPC_EMAIL_ERROR, 403);
    }
    if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
        return fail('Password must be at least 12 characters and no more than 72 bytes.');
    }
    if (password !== confirmPassword) {
        return fail('Password and confirmation do not match.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const verificationCode = createEmailVerificationCode();
    const verificationCodeHash = hashEmailVerificationCode(email, verificationCode);

    try {
        await db.query(
            `INSERT INTO users
                (full_name, email, password_hash, role, is_active,
                 email_verification_token_hash, email_verification_expires_at,
                 email_verification_attempts, email_verification_sent_at)
             VALUES (?, ?, ?, 'user', FALSE, ?,
                     CURRENT_TIMESTAMP + INTERVAL '${EMAIL_CODE_TTL_MINUTES} minutes', 0, CURRENT_TIMESTAMP)`,
            [
                fullName,
                email,
                passwordHash,
                verificationCodeHash
            ]
        );
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return fail('An account with that email address already exists.', 409);
        }
        throw error;
    }

    const emailResult = await sendEmailVerificationCode(email, fullName, verificationCode);
    if (!emailResult.sent) {
        try {
            await db.query(
                `DELETE FROM users
                 WHERE email = ? AND email_verification_token_hash = ? AND is_active = FALSE`,
                [email, verificationCodeHash]
            );
        } catch (error) {
            console.error('Could not remove account after verification email failure:', error.message);
        }
        return fail(
            'We could not send the verification code, so your account was not created. Please try again later.',
            503
        );
    }

    req.session.flash = {
        type: 'success',
        message: `A six-digit verification code was sent to ${email}.`
    };
    return res.redirect(`/auth/verify?email=${encodeURIComponent(email)}`);
});

router.get('/verify', async (req, res) => {
    const token = String(req.query.token || '').trim();
    if (token) {
        if (!/^[a-f0-9]{64}$/i.test(token)) {
            return renderVerificationPage(res, {
                error: 'This verification link is invalid.'
            }, 400);
        }

        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const [result] = await db.query(
            `UPDATE users
             SET is_active = TRUE,
                 email_verified_at = CURRENT_TIMESTAMP,
                 email_verification_token_hash = NULL,
                 email_verification_expires_at = NULL,
                 email_verification_attempts = 0
             WHERE role = 'user'
               AND is_active = FALSE
               AND email_verification_sent_at IS NULL
               AND email_verification_token_hash = ?
               AND email_verification_expires_at > CURRENT_TIMESTAMP`,
            [tokenHash]
        );

        if (!result.affectedRows) {
            return renderVerificationPage(res, {
                error: 'This verification link is invalid or has expired.'
            }, 400);
        }

        req.session.flash = {
            type: 'success',
            message: 'Your CSPC email has been verified. You can now sign in.'
        };
        return res.redirect('/auth/login');
    }

    const email = String(req.query.email || '').trim().toLowerCase();
    const cooldownSeconds = await getVerificationCooldown(email);
    return renderVerificationPage(res, { email, cooldownSeconds });
});

router.post('/verify', async (req, res) => {
    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const code = String((req.body && req.body.code) || '').trim();
    const renderError = async (error, status = 400, cooldownSeconds = 0) => {
        const cooldown = cooldownSeconds || await getVerificationCooldown(email);
        return renderVerificationPage(res, { email, error, cooldownSeconds: cooldown }, status);
    };

    if (!isValidEmailAddress(email) || !isCspcInstitutionalEmail(email)) {
        return renderError(CSPC_EMAIL_ERROR, 400);
    }
    if (!/^\d{6}$/.test(code)) {
        return renderError('Enter the six-digit verification code from your email.');
    }

    const verification = await db.withTransaction(async connection => {
        await connection.query(
            'SELECT pg_advisory_xact_lock(hashtext(?))',
            [email]
        );
        const [accounts] = await connection.query(
            `SELECT id, email_verification_token_hash, email_verification_attempts,
                    email_verification_expires_at > clock_timestamp() AS code_unexpired,
                    GREATEST(
                        0,
                        CEIL(EXTRACT(EPOCH FROM (
                            email_verification_sent_at +
                            INTERVAL '${EMAIL_CODE_RESEND_SECONDS} seconds' -
                            clock_timestamp()
                        )))
                    )::INTEGER AS cooldown_seconds
             FROM users
             WHERE LOWER(email) = LOWER(?) AND role = 'user' AND is_active = FALSE
             LIMIT 1
             FOR UPDATE`,
                [email]
        );
        const account = accounts[0];
        if (!account) return { status: 'not_pending' };

        const cooldownSeconds = Number(account.cooldown_seconds) || 0;
        const attempts = Number(account.email_verification_attempts) || 0;
        if (attempts >= EMAIL_CODE_MAX_ATTEMPTS) {
            return { status: 'attempts_exhausted', cooldownSeconds };
        }
        if (!account.code_unexpired || !account.email_verification_token_hash) {
            return { status: 'expired', cooldownSeconds };
        }
        if (!emailVerificationCodeMatches(
            email,
            code,
            account.email_verification_token_hash
        )) {
            const nextAttempts = attempts + 1;
            await connection.query(
                `UPDATE users
                 SET email_verification_attempts = ?,
                     email_verification_token_hash = CASE WHEN ? >= ${EMAIL_CODE_MAX_ATTEMPTS} THEN NULL ELSE email_verification_token_hash END,
                     email_verification_expires_at = CASE WHEN ? >= ${EMAIL_CODE_MAX_ATTEMPTS} THEN NULL ELSE email_verification_expires_at END
                 WHERE id = ?`,
                [
                    nextAttempts,
                    nextAttempts,
                    nextAttempts,
                    account.id
                ]
            );
            return {
                status: nextAttempts >= EMAIL_CODE_MAX_ATTEMPTS
                    ? 'attempts_exhausted'
                    : 'incorrect',
                remainingAttempts: EMAIL_CODE_MAX_ATTEMPTS - nextAttempts,
                cooldownSeconds
            };
        }

        await connection.query(
            `UPDATE users
             SET is_active = TRUE,
                 email_verified_at = CURRENT_TIMESTAMP,
                 email_verification_token_hash = NULL,
                 email_verification_expires_at = NULL,
                 email_verification_attempts = 0,
                 email_verification_sent_at = NULL
             WHERE id = ?`,
            [account.id]
        );
        await connection.query(
            'DELETE FROM login_attempts WHERE email = ?',
            [email]
        );
        return { status: 'verified' };
    });

    if (verification.status === 'verified') {
        req.session.flash = {
            type: 'success',
            message: 'Your CSPC email has been verified. You can now sign in.'
        };
        return res.redirect('/auth/login');
    }
    if (verification.status === 'incorrect') {
        return renderError(
            `Incorrect verification code. ${verification.remainingAttempts} attempt${verification.remainingAttempts === 1 ? '' : 's'} remaining.`,
            400,
            verification.cooldownSeconds
        );
    }
    if (verification.status === 'attempts_exhausted') {
        return renderError(
            'Too many incorrect codes. Request a new verification code to continue.',
            429,
            verification.cooldownSeconds
        );
    }
    if (verification.status === 'expired') {
        return renderError('This verification code has expired. Request a new code.', 400);
    }
    return renderError('No unverified account was found for this CSPC email address.', 404);
});

router.post('/verify/resend', async (req, res) => {
    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const fail = async (message, status = 400, cooldownSeconds = 0) => {
        const cooldown = cooldownSeconds || await getVerificationCooldown(email);
        return renderVerificationPage(res, {
            email,
            error: message,
            cooldownSeconds: cooldown
        }, status);
    };

    if (!isValidEmailAddress(email) || !isCspcInstitutionalEmail(email)) {
        return fail(CSPC_EMAIL_ERROR);
    }

    const code = createEmailVerificationCode();
    const codeHash = hashEmailVerificationCode(email, code);
    const resend = await db.withTransaction(async connection => {
        await connection.query(
            'SELECT pg_advisory_xact_lock(hashtext(?))',
            [email]
        );
        const [accounts] = await connection.query(
            `SELECT id, full_name, is_active,
                    GREATEST(
                        0,
                        CEIL(EXTRACT(EPOCH FROM (
                            email_verification_sent_at +
                               INTERVAL '${EMAIL_CODE_RESEND_SECONDS} seconds' -
                            clock_timestamp()
                        )))
                    )::INTEGER AS cooldown_seconds
             FROM users
             WHERE LOWER(email) = LOWER(?) AND role = 'user'
             LIMIT 1
             FOR UPDATE`,
            [email]
        );
        const account = accounts[0];
        if (!account || account.is_active) return { status: 'not_pending' };

        const cooldownSeconds = Number(account.cooldown_seconds) || 0;
        if (cooldownSeconds > 0) {
            return { status: 'cooldown', cooldownSeconds };
        }

        await connection.query(
            `UPDATE users
             SET email_verification_token_hash = ?,
                 email_verification_expires_at = clock_timestamp() + INTERVAL '${EMAIL_CODE_TTL_MINUTES} minutes',
                 email_verification_attempts = 0,
                 email_verification_sent_at = clock_timestamp()
             WHERE id = ?`,
            [codeHash, account.id]
        );
        return { status: 'sent', fullName: account.full_name };
    });

    if (resend.status === 'cooldown') {
        return fail(
            'Please wait before requesting another verification code.',
            429,
            resend.cooldownSeconds
        );
    }
    if (resend.status === 'not_pending') {
        return renderVerificationPage(res, {
            email,
            success: 'If an unverified account exists for this address, a new code has been sent.'
        });
    }

    const emailResult = await sendEmailVerificationCode(email, resend.fullName, code);
    if (!emailResult.sent) {
        try {
            await db.query(
                `UPDATE users
                 SET email_verification_token_hash = NULL,
                     email_verification_expires_at = NULL,
                     email_verification_attempts = 0,
                     email_verification_sent_at = NULL
                 WHERE LOWER(email) = LOWER(?) AND is_active = FALSE
                   AND email_verification_token_hash = ?`,
                [email, codeHash]
            );
        } catch (error) {
            console.error('Could not clear undelivered verification code:', error.message);
        }
        return fail('We could not send the verification code. Please try again later.', 503);
    }

    return renderVerificationPage(res, {
        email,
        success: 'A new verification code has been sent to your email.',
        cooldownSeconds: EMAIL_CODE_RESEND_SECONDS
    });
});

<<<<<<< HEAD
// Log out (support both direct browser access and forms)
function logout(req, res) {
=======
// Log out only through the POST form (with its CSRF token), so another
// site cannot sign users out with a plain link or image tag.
router.post('/logout', (req, res) => {
>>>>>>> 05a33778b3c40926902906274babc25579081d42
    req.session.destroy((err) => {
        if (err) {
            console.error(err);
        }

        res.clearCookie('school_feedback.sid');
        res.redirect('/auth/login');
    });
<<<<<<< HEAD
}

router.get('/logout', logout);
router.post('/logout', logout);
=======
});
>>>>>>> 05a33778b3c40926902906274babc25579081d42

// ---- Staff account management (admin only) ----

async function renderStaffPage(
    res,
    { error = null, success = null, values = {}, editAccount = null } = {},
    status = 200
) {
    const [[departments], [staff]] = await Promise.all([
        db.query('SELECT id, department_name FROM departments ORDER BY department_name ASC'),
        db.query(
            `SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.created_at, d.department_name
             FROM users u
             LEFT JOIN departments d ON u.department_id = d.id
             ORDER BY u.created_at DESC, u.id DESC`
        )
    ]);

    res.status(status).render('create-staff', {
        departments,
        staff,
        roles: ASSIGNABLE_ROLES.map(value => ({ value, label: roleLabel(value) })),
        error,
        success,
        values: Object.keys(values).length ? values : (editAccount || {}),
        editAccount,
        primaryAdminId: PRIMARY_ADMIN_ID
    });
}

router.get('/create-staff', requireAdmin, async (req, res) => {
    const editId = String(req.query.edit || '');
    if (!editId) {
        return renderStaffPage(res);
    }

    if (!/^\d+$/.test(editId) || Number(editId) < 1) {
        return res.status(404).render('error', {
            code: 404,
            title: 'Not found',
            message: 'That account could not be found.'
        });
    }

    const [accounts] = await db.query(
        'SELECT id, full_name, email, role, department_id FROM users WHERE id = ? LIMIT 1',
        [Number(editId)]
    );

    if (!accounts.length) {
        return res.status(404).render('error', {
            code: 404,
            title: 'Not found',
            message: 'That account could not be found.'
        });
    }

    await renderStaffPage(res, { editAccount: accounts[0] });
});

router.post('/create-staff', requireAdmin, async (req, res) => {
    const body = req.body || {};
    const action = String(body.account_action || 'create');

    if (action === 'delete') {
        const accountIdInput = String(body.account_id || '');
        if (!/^\d+$/.test(accountIdInput) || Number(accountIdInput) < 1) {
            return renderStaffPage(res, { error: 'Select a valid account to delete.' }, 400);
        }

        const accountId = Number(accountIdInput);
        if (accountId === Number(req.session.user.id)) {
            return renderStaffPage(res, {
                error: 'You cannot delete the account you are currently signed in with.'
            }, 403);
        }

        try {
            await db.withTransaction(async connection => {
                const [accounts] = await connection.query(
                    'SELECT id, role FROM users WHERE id = ? FOR UPDATE',
                    [accountId]
                );

                if (!accounts.length) {
                    throw accountActionError('ACCOUNT_NOT_FOUND', 'That account no longer exists.');
                }

                if (isProtectedAdmin(accounts[0])) {
                    throw accountActionError(
                        'ACCOUNT_PROTECTED',
                        'The primary System Administrator account is protected from deletion.'
                    );
                }

                const [references] = await connection.query(
                    `SELECT
                        (SELECT COUNT(*) FROM feedback WHERE submitted_by = ?) AS submissions,
                        (SELECT COUNT(*) FROM feedback_history WHERE changed_by = ?) AS feedback_changes,
                        (SELECT COUNT(*) FROM feedback_assignment_history WHERE changed_by = ?) AS assignment_changes`,
                    [accountId, accountId, accountId]
                );

                const referenceCounts = references[0];
                if (
                    Number(referenceCounts.submissions) ||
                    Number(referenceCounts.feedback_changes) ||
                    Number(referenceCounts.assignment_changes)
                ) {
                    throw accountActionError(
                        'ACCOUNT_HAS_HISTORY',
                        'This account is linked to feedback or feedback history. It was not deleted so that records and attribution remain intact.'
                    );
                }

                await connection.query('DELETE FROM users WHERE id = ?', [accountId]);
            });
        } catch (err) {
            const status = {
                ACCOUNT_NOT_FOUND: 404,
                ACCOUNT_PROTECTED: 403,
                ACCOUNT_HAS_HISTORY: 409
            }[err.code];
            if (!status) throw err;
            return renderStaffPage(res, { error: err.message }, status);
        }

        return renderStaffPage(res, { success: 'Account deleted.' });
    }

    if (action === 'status') {
        const accountId = String(body.account_id || '');
        const activeInput = String(body.is_active || '');
        if (!/^\d+$/.test(accountId) || Number(accountId) < 1 || !['0', '1'].includes(activeInput)) {
            return renderStaffPage(res, { error: 'Select a valid account status.' }, 400);
        }
        if (Number(accountId) === Number(req.session.user.id)) {
            return renderStaffPage(res, {
                error: 'You cannot deactivate the account you are currently signed in with.'
            }, 403);
        }
        if (Number(accountId) === PRIMARY_ADMIN_ID && activeInput === '0') {
            return renderStaffPage(res, {
                error: 'The primary System Administrator account cannot be deactivated.'
            }, 403);
        }
        const [targetAccounts] = await db.query(
            'SELECT role, email_verified_at FROM users WHERE id = ? LIMIT 1',
            [Number(accountId)]
        );
        if (!targetAccounts.length) {
            return renderStaffPage(res, { error: 'That account no longer exists.' }, 404);
        }
        if (
            activeInput === '1' &&
            targetAccounts[0].role === 'user' &&
            !targetAccounts[0].email_verified_at
        ) {
            return renderStaffPage(res, {
                error: 'An account cannot be activated before its email address is verified.'
            }, 409);
        }
        const [result] = await db.query(
            'UPDATE users SET is_active = ? WHERE id = ?',
            [activeInput === '1', Number(accountId)]
        );
        if (!result.affectedRows) {
            return renderStaffPage(res, { error: 'That account no longer exists.' }, 404);
        }
        return renderStaffPage(res, {
            success: activeInput === '1' ? 'Account activated.' : 'Account deactivated.'
        });
    }

    if (action === 'edit') {
        const accountIdInput = String(body.account_id || '');
        if (!/^\d+$/.test(accountIdInput) || Number(accountIdInput) < 1) {
            return renderStaffPage(res, { error: 'Select a valid account to edit.' }, 400);
        }

        const accountId = Number(accountIdInput);
        const [accounts] = await db.query(
            `SELECT id, full_name, email, role, department_id, email_verified_at
             FROM users WHERE id = ? LIMIT 1`,
            [accountId]
        );

        if (!accounts.length) {
            return renderStaffPage(res, { error: 'That account no longer exists.' }, 404);
        }

        const editAccount = accounts[0];
        if (isProtectedAdmin(editAccount)) {
            return renderStaffPage(res, {
                error: 'The primary System Administrator account is protected from modification.'
            }, 403);
        }

        const form = readStaffForm(body);
        const showError = (error, status = 400) =>
            renderStaffPage(res, { error, values: form.values, editAccount }, status);

        if (form.error) {
            return showError(form.error);
        }
        if (
            editAccount.role === 'user' &&
            !editAccount.email_verified_at &&
            form.role !== 'user'
        ) {
            return showError(
                'An unverified account cannot be assigned a staff role.',
                409
            );
        }
        if (editAccount.role !== 'user' && form.role === 'user') {
            return showError(
                'Registered user accounts must be created through the email verification process.',
                403
            );
        }

        try {
            const [result] = await db.query(
                `UPDATE users
                 SET full_name = ?, email = ?, role = ?, department_id = ?
                 WHERE id = ? AND id <> ?`,
                [
                    form.fullName,
                    form.email,
                    form.role,
                    form.departmentId,
                    accountId,
                    PRIMARY_ADMIN_ID
                ]
            );

            if (!result.affectedRows) {
                const [currentAccounts] = await db.query(
                    'SELECT id, role FROM users WHERE id = ? LIMIT 1',
                    [accountId]
                );

                if (!currentAccounts.length) {
                    return showError('That account no longer exists.', 404);
                }

                if (isProtectedAdmin(currentAccounts[0])) {
                    return showError(
                        'The primary System Administrator account is protected from modification.',
                        403
                    );
                }
            }
        } catch (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return showError('That email address is already registered.', 409);
            }

            if (err.code === 'ER_NO_REFERENCED_ROW_2') {
                return showError('The selected department does not exist.');
            }

            throw err;
        }

        return renderStaffPage(res, { success: `Account updated for ${form.fullName}.` });
    }

    if (action !== 'create') {
        return renderStaffPage(res, { error: 'Choose a valid account action.' }, 400);
    }

    const form = readStaffForm(body, { requirePassword: true });
    const showError = (error, status = 400) =>
        renderStaffPage(res, { error, values: form.values }, status);

    if (form.error) {
        return showError(form.error);
    }
    if (form.role === 'user') {
        return showError(
            'Registered user accounts must be created through the email verification process.',
            403
        );
    }

    const passwordHash = await bcrypt.hash(form.password, 12);

    try {
        await db.query(
            `INSERT INTO users (full_name, email, password_hash, role, department_id)
             VALUES (?, ?, ?, ?, ?)`,
            [form.fullName, form.email, passwordHash, form.role, form.departmentId]
        );
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return showError('That email address is already registered.', 409);
        }

        if (err.code === 'ER_NO_REFERENCED_ROW_2') {
            return showError('The selected department does not exist.');
        }

        throw err;
    }

    await renderStaffPage(res, {
        success: `Account created for ${form.fullName}.`
    });
});

module.exports = router;
