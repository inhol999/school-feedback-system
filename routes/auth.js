const express = require('express');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const router = express.Router();
const db = require('../config/db');
const { requireAdmin, loginLockedFor, recordFailedLogin, clearFailedLogins } = require('../middleware/auth');
const { DEPT_ROLES, ASSIGNABLE_ROLES } = require('../lib/constants');
const { roleLabel } = require('../lib/helpers');
const { isValidEmailAddress, isCspcInstitutionalEmail } = require('../lib/emailValidation');
const { appUrl } = require('../lib/appUrl');
const { sendEmailVerification } = require('../lib/mailer');

const PRIMARY_ADMIN_ID = 1;
const CSPC_EMAIL_ERROR = 'Registration is restricted to official CSPC institutional email accounts (@my.cspc.edu.ph).';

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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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

    res.render('login', { error: null, email: '' });
});

// Process the login form
router.post('/login', async (req, res) => {
    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const password = String((req.body && req.body.password) || '');

    const fail = (status, error) =>
        res.status(status).render('login', { error, email });

    if (!email || !password) {
        return fail(400, 'Enter your email and password.');
    }

    const waitMinutes = await loginLockedFor(req, email);
    if (waitMinutes > 0) {
        return fail(
            429,
            `Too many failed attempts. Try again in ${waitMinutes} minute${waitMinutes === 1 ? '' : 's'}.`
        );
    }

    const [results] = await db.query(
        `SELECT id, full_name, email, password_hash, role, department_id, is_active,
                email_verified_at
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [email]
    );

    const account = results[0];
    const passwordMatches = account && account.is_active
        ? await bcrypt.compare(password, account.password_hash)
        : false;

    if (!passwordMatches) {
        await recordFailedLogin(req, email);
        if (account && account.role === 'user' && !account.is_active &&
            account.email_verified_at == null) {
            return fail(403, 'Verify your CSPC email address before signing in.');
        }
        return fail(401, 'Invalid email or password.');
    }

    await clearFailedLogins(req, email);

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
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    let verifyUrl;
    try {
        verifyUrl = appUrl(`/auth/verify?token=${verificationToken}`);
    } catch (error) {
        console.error('Could not build the account verification URL:', error.message);
        return fail('Account registration is temporarily unavailable. Please try again later.', 503);
    }

    try {
        await db.query(
            `INSERT INTO users
                (full_name, email, password_hash, role, is_active,
                 email_verification_token_hash, email_verification_expires_at)
             VALUES (?, ?, ?, 'user', FALSE, ?, ?)`,
            [fullName, email, passwordHash, verificationTokenHash, verificationExpiresAt]
        );
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return fail('An account with that email address already exists.', 409);
        }
        throw error;
    }

    const emailResult = await sendEmailVerification(email, fullName, verifyUrl);
    if (!emailResult.sent) {
        try {
            await db.query(
                `DELETE FROM users
                 WHERE email = ? AND email_verification_token_hash = ? AND is_active = FALSE`,
                [email, verificationTokenHash]
            );
        } catch (error) {
            console.error('Could not remove account after verification email failure:', error.message);
        }
        return fail(
            'We could not send the verification email, so your account was not created. Please try again later.',
            503
        );
    }

    req.session.flash = {
        type: 'success',
        message: 'Account created. Check your CSPC email and verify it before signing in.'
    };
    return res.redirect('/auth/login');
});

router.get('/verify', async (req, res) => {
    const token = String(req.query.token || '').trim();
    if (!/^[a-f0-9]{64}$/i.test(token)) {
        return res.status(400).render('login', {
            error: 'This verification link is invalid.',
            email: ''
        });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const [accounts] = await db.query(
        `SELECT id FROM users
         WHERE role = 'user'
           AND email_verification_token_hash = ?
           AND email_verification_expires_at > CURRENT_TIMESTAMP
         LIMIT 1`,
        [tokenHash]
    );

    if (!accounts.length) {
        return res.status(400).render('login', {
            error: 'This verification link is invalid or has expired.',
            email: ''
        });
    }

    await db.query(
        `UPDATE users
         SET is_active = TRUE,
             email_verified_at = CURRENT_TIMESTAMP,
             email_verification_token_hash = NULL,
             email_verification_expires_at = NULL
         WHERE id = ?`,
        [accounts[0].id]
    );

    req.session.flash = {
        type: 'success',
        message: 'Your CSPC email has been verified. You can now sign in.'
    };
    return res.redirect('/auth/login');
});

// Log out (support both direct browser access and forms)
router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error(err);
        }

        res.clearCookie('school_feedback.sid');
        res.redirect('/auth/login');
    });
});

router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error(err);
        }

        res.clearCookie('school_feedback.sid');
        res.redirect('/auth/login');
    });
});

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
            'SELECT id, full_name, email, role, department_id FROM users WHERE id = ? LIMIT 1',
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
