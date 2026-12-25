require('dotenv').config();
const nodemailer = require('nodemailer');
const { appUrl } = require('./appUrl');
let warnedSenderMismatch = false;

function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function createTransporter() {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });
}

function senderAddress() {
    const smtpUser = String(process.env.SMTP_USER || '').trim();
    const configuredSender = String(process.env.MAIL_FROM || '').trim();

    if (
        configuredSender &&
        smtpUser &&
        configuredSender.toLowerCase() !== smtpUser.toLowerCase()
    ) {
        if (!warnedSenderMismatch) {
            console.warn('MAIL_FROM differs from SMTP_USER; using the authenticated Gmail account as sender.');
            warnedSenderMismatch = true;
        }
        return smtpUser;
    }

    return configuredSender || smtpUser;
}

function formatReferenceNumber(code) {
    const normalized = String(code || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
    return normalized.replace(/(.{4})(?=.)/g, '$1-');
}

async function sendEmail({ to, subject, text, html }) {
    try {
        const transporter = createTransporter();
        if (!transporter) {
            return { sent: false, error: 'SMTP_USER and SMTP_PASS are not configured.' };
        }

        await transporter.sendMail({
            from: senderAddress(),
            to,
            subject,
            text,
            html
        });
        return { sent: true };
    } catch (error) {
        console.error('Email delivery failed:', error.message);
        return { sent: false, error: 'Your request was saved, but its email notification could not be delivered.' };
    }
}

async function sendSubmissionConfirmation(feedback, destination) {
    if (!destination) return { sent: false, error: null };
    const trackUrl = appUrl(`/feedback/track?code=${encodeURIComponent(feedback.reference_code)}`);
    const sentAt = new Date(feedback.created_at).toLocaleString('en-PH', {
        timeZone: 'Asia/Manila',
        dateStyle: 'medium',
        timeStyle: 'short'
    });
    const subject = `Request received: ${feedback.subject}`;
    const trackingNumber = feedback.reference_code;
    const referenceNumber = feedback.is_anonymous
        ? formatReferenceNumber(feedback.anonymous_reference_code)
        : null;
    const text = [
        'Your school feedback request has been received.',
        `Tracking number: ${trackingNumber}`,
        ...(referenceNumber ? [`Anonymous reference number: ${referenceNumber}`] : []),
        `Request title/type: ${feedback.subject} (${feedback.feedback_type || 'Feedback'})`,
        `Status: ${feedback.status_name || 'Pending'}`,
        `Submitted: ${sentAt}`,
        `Track status: ${trackUrl}`,
        'Open the tracking link to see status changes and public updates.'
    ].join('\n');
    const html = `<p>Your school feedback request has been received.</p>
        <p><strong>Tracking number:</strong> ${escapeHtml(trackingNumber)}</p>
        ${referenceNumber ? `<p><strong>Anonymous reference number:</strong> ${escapeHtml(referenceNumber)}</p>` : ''}
        <p><strong>Request title/type:</strong> ${escapeHtml(feedback.subject)} (${escapeHtml(feedback.feedback_type || 'Feedback')})</p>
        <p><strong>Status:</strong> ${escapeHtml(feedback.status_name || 'Pending')}</p>
        <p><strong>Submitted:</strong> ${escapeHtml(sentAt)}</p>
        <p><a href="${escapeHtml(trackUrl)}">Track your request status</a></p>
        <p>The tracking page shows status changes and public updates.</p>`;
    return sendEmail({ to: destination, subject, text, html });
}

function createDepartmentSubmissionEmail(feedback) {
    const trackingNumber = formatReferenceNumber(feedback.reference_code);
    const submittedAt = new Date(feedback.created_at).toLocaleString('en-PH', {
        timeZone: 'Asia/Manila',
        dateStyle: 'medium',
        timeStyle: 'short'
    });
    const submitterDetails = Number(feedback.is_anonymous) === 1
        ? []
        : [
            feedback.submitter_name ? `Submitter: ${feedback.submitter_name}` : '',
            feedback.submitter_email ? `Submitter email: ${feedback.submitter_email}` : ''
        ].filter(Boolean);
    const identityText = submitterDetails.length
        ? `\n${submitterDetails.join('\n')}`
        : '';
    const identityHtml = submitterDetails
        .map(detail => `<p>${escapeHtml(detail)}</p>`)
        .join('');
    const subject = `New request ${trackingNumber}: ${feedback.subject}`;
    const text = [
        'A new request has been routed to your department.',
        `Tracking number: ${trackingNumber}`,
        `Category: ${feedback.category_name}`,
        `Department: ${feedback.department_name}`,
        `Type: ${feedback.feedback_type || 'Feedback'}`,
        `Submitted: ${submittedAt}`,
        `Subject: ${feedback.subject}`,
        `Details: ${feedback.description}`
    ].join('\n') + identityText;
    const html = `<p>A new request has been routed to your department.</p>
        <p><strong>Tracking number:</strong> ${escapeHtml(trackingNumber)}</p>
        <p><strong>Category:</strong> ${escapeHtml(feedback.category_name)}</p>
        <p><strong>Department:</strong> ${escapeHtml(feedback.department_name)}</p>
        <p><strong>Type:</strong> ${escapeHtml(feedback.feedback_type || 'Feedback')}</p>
        <p><strong>Submitted:</strong> ${escapeHtml(submittedAt)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(feedback.subject)}</p>
        <p><strong>Details:</strong><br>${escapeHtml(feedback.description).replace(/\n/g, '<br>')}</p>
        ${identityHtml}`;

    return { subject, text, html };
}

async function sendDepartmentSubmissionNotification(feedback, destination) {
    if (!destination) return { sent: false, error: null };
    return sendEmail({
        to: destination,
        ...createDepartmentSubmissionEmail(feedback)
    });
}

async function sendStatusUpdate(feedback, destination, statusName, remarks) {
    if (!destination) return { sent: false, error: null };
    const trackUrl = appUrl(`/feedback/track?code=${encodeURIComponent(feedback.reference_code)}`);
    const subject = `Request update: ${feedback.subject}`;
    const publicNote = remarks ? `Administrator remarks: ${remarks}` : '';
    const trackingNumber = feedback.reference_code;
    const referenceNumber = feedback.is_anonymous
        ? formatReferenceNumber(feedback.anonymous_reference_code)
        : null;
    const text = [
        `The status of your request "${feedback.subject}" has changed to ${statusName}.`,
        `Tracking number: ${trackingNumber}`,
        ...(referenceNumber ? [`Anonymous reference number: ${referenceNumber}`] : []),
        publicNote,
        `Track status: ${trackUrl}`
    ].filter(Boolean).join('\n');
    const html = `<p>The status of your request <strong>${escapeHtml(feedback.subject)}</strong>
        has changed to <strong>${escapeHtml(statusName)}</strong>.</p>
        <p><strong>Tracking number:</strong> ${escapeHtml(trackingNumber)}</p>
        ${referenceNumber ? `<p><strong>Anonymous reference number:</strong> ${escapeHtml(referenceNumber)}</p>` : ''}
        ${remarks ? `<p><strong>Administrator remarks:</strong><br>${escapeHtml(remarks).replace(/\n/g, '<br>')}</p>` : ''}
        <p><a href="${escapeHtml(trackUrl)}">Track your request</a></p>`;
    return sendEmail({ to: destination, subject, text, html });
}

async function sendEmailVerificationCode(destination, fullName, code) {
    if (!destination) return { sent: false, error: null };
    const subject = 'Verify your CSPC school feedback account';
    const text = [
        `Hello ${fullName || 'CSPC user'},`,
        '',
        'Enter this verification code to activate your account:',
        code,
        '',
        'This verification code expires in 5 minutes.',
        'Do not share this code with anyone.',
        'If you did not create this account, you can ignore this email.'
    ].join('\n');
    const html = `<p>Hello ${escapeHtml(fullName || 'CSPC user')},</p>
        <p>Enter this verification code to activate your account:</p>
        <p style="font-size:24px;font-weight:bold;letter-spacing:4px">${escapeHtml(code)}</p>
        <p>This verification code expires in 5 minutes. Do not share it with anyone.</p>
        <p>If you did not create this account, you can ignore this email.</p>`;
    return sendEmail({ to: destination, subject, text, html });
}

module.exports = {
    sendSubmissionConfirmation,
    createDepartmentSubmissionEmail,
    sendDepartmentSubmissionNotification,
    sendStatusUpdate,
    sendEmailVerificationCode
};
