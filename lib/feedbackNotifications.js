const db = require('../config/db');
const {
    sendDepartmentSubmissionNotification,
    sendStatusUpdate
} = require('./mailer');

const DEPARTMENT_ADMIN_ROLES = [
    'department_head',
    'administrative_staff',
    'guidance_staff',
    'it_staff',
    'student_services_staff'
];

async function notifyDepartmentNewSubmission(referenceCode) {
    const [rows] = await db.query(
        `SELECT f.reference_code, f.is_anonymous, f.submitter_name, f.submitter_email,
                f.subject, f.description, f.feedback_type, f.created_at,
                c.category_name, d.id AS department_id, d.department_name
         FROM feedback f
         JOIN categories c ON c.id = f.category_id
         JOIN departments d ON d.id = f.assigned_department_id
         WHERE f.reference_code = ?
         LIMIT 1`,
        [referenceCode]
    );
    if (!rows.length) throw new Error('Submitted feedback could not be found for department notification.');

    const feedback = rows[0];
    const rolePlaceholders = DEPARTMENT_ADMIN_ROLES.map(() => '?').join(', ');
    let [recipients] = await db.query(
        `SELECT email
         FROM users
         WHERE department_id = ?
           AND is_active = TRUE
           AND role IN (${rolePlaceholders})
           AND email IS NOT NULL
           AND BTRIM(email) <> ''
         ORDER BY id`,
        [feedback.department_id, ...DEPARTMENT_ADMIN_ROLES]
    );

    if (!recipients.length) {
        [recipients] = await db.query(
            `SELECT email
             FROM users
             WHERE department_id = ?
               AND is_active = TRUE
               AND role = 'faculty'
               AND email IS NOT NULL
               AND BTRIM(email) <> ''
             ORDER BY id`,
            [feedback.department_id]
        );
    }

    if (!recipients.length) {
        return {
            sent: false,
            error: `Your request was saved, but no active notification recipient is configured for ${feedback.department_name}.`
        };
    }

    const results = await Promise.all(
        recipients.map(({ email }) => sendDepartmentSubmissionNotification(feedback, email))
    );
    if (results.some(result => !result.sent)) {
        return {
            sent: false,
            error: `Your request was saved, but its notification could not be delivered to all staff in ${feedback.department_name}.`
        };
    }

    return { sent: true, error: null };
}

async function notifyFeedbackUpdate(feedbackId, statusName, remarks = null) {
    const [rows] = await db.query(
        `SELECT f.id, f.reference_code, f.anonymous_reference_code,
                f.is_anonymous, f.subject, f.submitter_email,
                s.status_name AS current_status,
                (SELECT h.changed_at
                 FROM feedback_history h
                 WHERE h.feedback_id = f.id
                   AND h.new_status_id = f.status_id
                   AND h.old_status_id IS DISTINCT FROM h.new_status_id
                 ORDER BY h.changed_at DESC, h.id DESC
                 LIMIT 1) AS status_changed_at,
                u.id AS user_id, u.email AS account_email,
                u.role AS account_role
         FROM feedback f
         JOIN statuses s ON s.id = f.status_id
         LEFT JOIN users u ON u.id = f.submitted_by
         WHERE f.id = ?
         LIMIT 1`,
        [feedbackId]
    );
    if (!rows.length) throw new Error('Updated feedback could not be found for notification.');

    const feedback = rows[0];
    if (feedback.current_status !== statusName || !feedback.status_changed_at) {
        return { sent: false, error: null };
    }

    const registeredUserId = feedback.account_role === 'user' ? feedback.user_id : null;
    const destination = registeredUserId
        ? feedback.account_email
        : (Number(feedback.is_anonymous) === 1
            ? null
            : (feedback.submitter_email || null));
    const message = `Request "${feedback.subject}" is now ${statusName}.`;

    if (registeredUserId) {
        await db.query(
            `INSERT INTO user_notifications (user_id, feedback_id, subject, message)
             SELECT ?, ?, ?, ?
             WHERE NOT EXISTS (
                 SELECT 1
                 FROM user_notifications
                 WHERE user_id = ?
                   AND feedback_id = ?
                   AND message = ?
                   AND created_at >= ?
             )`,
            [
                registeredUserId,
                feedback.id,
                `Request update: ${feedback.subject}`,
                message,
                registeredUserId,
                feedback.id,
                message,
                feedback.status_changed_at
            ]
        );
    }

    if (!destination) return { sent: false, error: null };
    try {
        return await sendStatusUpdate(feedback, destination, statusName, remarks);
    } catch (error) {
        console.error(`Status email failed for feedback ${feedback.id}:`, error.message);
        return { sent: false, error: 'The request was updated, but its email notification could not be delivered.' };
    }
}

module.exports = { notifyDepartmentNewSubmission, notifyFeedbackUpdate };
