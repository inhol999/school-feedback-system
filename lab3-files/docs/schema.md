# Schema — School Feedback and Suggestion System

PostgreSQL. Created by `npm run db:migrate` from `database/migrations/POSTGRES_001` … `POSTGRES_007`.
All `id` columns are `BIGINT` identity primary keys. Timestamps are `TIMESTAMPTZ` and default to the current time.

**Retention.** The system has no automatic deletion job. "Kept" below means the row stays until a maintainer deletes it in the database. Accounts are deactivated (`users.is_active = false`), never deleted from the site, so the feedback they submitted keeps its history.

## users — accounts of every role

| Table.column | Type | Purpose | Required | Retention |
| --- | --- | --- | --- | --- |
| users.id | BIGINT | Primary key | Yes | Kept |
| users.full_name | VARCHAR(150) | Name shown to staff and on the dashboard | Yes | Until account deletion |
| users.email | VARCHAR(254) | Login identity; notifications. Unique, case-insensitive (`LOWER(email)` index) | Yes | Until account deletion |
| users.password_hash | VARCHAR(255) | bcrypt hash of the password; the password itself is never stored | Yes | Until account deletion |
| users.role | VARCHAR(50) | `user`, `admin`, `administrative_staff`, `department_head`, `guidance_staff`, `it_staff`, `student_services_staff`, `faculty`, `institutional_management` (CHECK) | Yes | Until account deletion |
| users.department_id | BIGINT → departments.id | Department inbox a staff member works in; NULL for users, admins, management | No | Until account deletion |
| users.is_active | BOOLEAN | `false` blocks login (deactivated, or registered but not yet verified) | Yes (default true) | Until account deletion |
| users.created_at | TIMESTAMPTZ | When the account was created | Yes | Until account deletion |
| users.email_verified_at | TIMESTAMPTZ | When the 6-digit email code was confirmed; NULL = not verified | No | Until account deletion |
| users.email_verification_token_hash | VARCHAR(64) | HMAC-SHA256 of the current email code (never the code itself) | No | Cleared when verified |
| users.email_verification_expires_at | TIMESTAMPTZ | Code expiry (5 minutes after sending) | No | Cleared when verified |
| users.email_verification_attempts | INTEGER | Wrong codes entered for the current code (max 5) | Yes (default 0) | Reset on each new code |
| users.email_verification_sent_at | TIMESTAMPTZ | When the last code was sent (resend throttling) | No | Cleared when verified |

## feedback — one row per submission

| Table.column | Type | Purpose | Required | Retention |
| --- | --- | --- | --- | --- |
| feedback.id | BIGINT | Primary key; the id in `/user/requests/:id` and `/feedback/view/:id` | Yes | Kept |
| feedback.reference_code | VARCHAR(32) | Tracking number (32 hex characters, shown in groups of 4). Unique | Yes | Kept |
| feedback.anonymous_reference_code | VARCHAR(32) | Second, separate reference number for anonymous submissions. Unique when present | No | Kept |
| feedback.submitter_name | VARCHAR(150) | Name copied from the account; NULL for anonymous submissions | No | Kept |
| feedback.submitter_email | VARCHAR(254) | Where confirmation and status emails go. Never shown to staff for anonymous submissions | No | Kept |
| feedback.is_anonymous | SMALLINT | 1 = submitted while logged out, no name collected (CHECK 0/1) | Yes (default 0) | Kept |
| feedback.category_id | BIGINT → categories.id | Topic chosen by the submitter | Yes | Kept |
| feedback.feedback_type | VARCHAR(20) | `Feedback`, `Concern`, or `Suggestion` (CHECK) | Yes | Kept |
| feedback.subject | VARCHAR(200) | Short title, 1–200 characters | Yes | Kept |
| feedback.description | TEXT | Details, 1–5,000 characters (enforced by the app) | Yes | Kept |
| feedback.status_id | BIGINT → statuses.id | Current status | Yes | Kept |
| feedback.assigned_department_id | BIGINT → departments.id | Department the administrator assigned; NULL until assigned | No | Kept |
| feedback.submitted_by | BIGINT → users.id | Owner account; NULL for anonymous; set NULL if the account is deleted | No | Kept |
| feedback.created_at | TIMESTAMPTZ | Submission time | Yes | Kept |

## feedback_attachments — files attached to a submission

| Table.column | Type | Purpose | Required | Retention |
| --- | --- | --- | --- | --- |
| feedback_attachments.id | BIGINT | Primary key; the id in the download URL | Yes | With the feedback |
| feedback_attachments.feedback_id | BIGINT → feedback.id | Owning submission (deleted with it) | Yes | With the feedback |
| feedback_attachments.original_name | VARCHAR(255) | File name the user uploaded, shown on download | Yes | With the feedback |
| feedback_attachments.storage_name | VARCHAR(100) | Random UUID file name inside `UPLOAD_DIR`. Unique | Yes | With the feedback |
| feedback_attachments.mime_type | VARCHAR(100) | PDF, PNG, JPEG, WebP, TXT, or DOCX | Yes | With the feedback |
| feedback_attachments.file_size | BIGINT | Bytes, > 0, at most 8 MB | Yes | With the feedback |
| feedback_attachments.uploaded_at | TIMESTAMPTZ | Upload time | Yes | With the feedback |

## feedback_history — status changes

| Table.column | Type | Purpose | Required | Retention |
| --- | --- | --- | --- | --- |
| feedback_history.id | BIGINT | Primary key | Yes | With the feedback |
| feedback_history.feedback_id | BIGINT → feedback.id | Submission that changed (deleted with it) | Yes | With the feedback |
| feedback_history.changed_by | BIGINT → users.id | Staff member or administrator who changed it; NULL if account deleted | No | With the feedback |
| feedback_history.old_status_id | BIGINT → statuses.id | Status before the change | No | With the feedback |
| feedback_history.new_status_id | BIGINT → statuses.id | Status after the change | Yes | With the feedback |
| feedback_history.remarks | TEXT | Note or action report written by staff | No | With the feedback |
| feedback_history.visible_to_submitter | SMALLINT | 0 = internal staff note hidden from the submitter (CHECK 0/1) | Yes (default 1) | With the feedback |
| feedback_history.changed_at | TIMESTAMPTZ | Time of the change | Yes | With the feedback |

## feedback_assignment_history — department assignments

| Table.column | Type | Purpose | Required | Retention |
| --- | --- | --- | --- | --- |
| feedback_assignment_history.id | BIGINT | Primary key | Yes | With the feedback |
| feedback_assignment_history.feedback_id | BIGINT → feedback.id | Submission that was assigned | Yes | With the feedback |
| feedback_assignment_history.changed_by | BIGINT → users.id | Administrator who assigned it | No | With the feedback |
| feedback_assignment_history.old_department_id | BIGINT → departments.id | Previous department | No | With the feedback |
| feedback_assignment_history.new_department_id | BIGINT → departments.id | New department | Yes | With the feedback |
| feedback_assignment_history.remarks | TEXT | Assignment note | No | With the feedback |
| feedback_assignment_history.changed_at | TIMESTAMPTZ | Time of the assignment | Yes | With the feedback |

## user_notifications — dashboard notifications for registered users

| Table.column | Type | Purpose | Required | Retention |
| --- | --- | --- | --- | --- |
| user_notifications.id | BIGINT | Primary key | Yes | Kept |
| user_notifications.user_id | BIGINT → users.id | Recipient (deleted with the account) | Yes | Until account deletion |
| user_notifications.feedback_id | BIGINT → feedback.id | Submission the notice is about | Yes | With the feedback |
| user_notifications.subject | VARCHAR(200) | Notice title | Yes | Kept |
| user_notifications.message | TEXT | Notice text | Yes | Kept |
| user_notifications.created_at | TIMESTAMPTZ | When it was created | Yes | Kept |
| user_notifications.read_at | TIMESTAMPTZ | When the user marked it read; NULL = unread | No | Kept |

## login_attempts — failed-login counter for lockout

| Table.column | Type | Purpose | Required | Retention |
| --- | --- | --- | --- | --- |
| login_attempts.email | VARCHAR(254) | Account being tried (lower case) | Yes | Cleared on successful login |
| login_attempts.ip_address | VARCHAR(100) | Address of the attempt | Yes | Cleared on successful login |
| login_attempts.attempts | INTEGER | Consecutive wrong passwords; 10 locks the account | Yes (default 0) | Cleared on successful login |
| login_attempts.window_started_at | TIMESTAMPTZ | Start of the counting window | Yes | Cleared on successful login |
| login_attempts.locked_until | TIMESTAMPTZ | Login refused until this time (10 minutes) | No | Cleared on successful login |

## user_sessions — login sessions (connect-pg-simple)

| Table.column | Type | Purpose | Required | Retention |
| --- | --- | --- | --- | --- |
| user_sessions.sid | VARCHAR | Session id from the `school_feedback.sid` cookie (primary key) | Yes | Until expiry |
| user_sessions.sess | JSON | Logged-in user id/role, CSRF token, flash messages | Yes | Until expiry |
| user_sessions.expire | TIMESTAMPTZ | Expiry, 2 hours after last activity; expired rows are pruned automatically | Yes | Deleted after expiry |

## Lookup tables (seeded by POSTGRES_001)

| Table.column | Type | Purpose | Required | Retention |
| --- | --- | --- | --- | --- |
| departments.id / departments.department_name | BIGINT / VARCHAR(100) unique | 1 IT Department, 2 Academic Department, 3 Facilities Department, 4 Student Services, 5 Guidance Office, 6 Administration | Yes | Permanent |
| categories.id / categories.category_name | BIGINT / VARCHAR(100) unique | 1 Academic, 2 Facilities, 3 Internet and Technology, 4 Teaching, 5 Student Services, 6 Other | Yes | Permanent |
| statuses.id / statuses.status_name | BIGINT / VARCHAR(50) unique | 1 Pending, 2 Under Review, 3 In Progress, 4 Resolved, 5 Assigned, 6 Awaiting Admin Review, 7 Returned for Further Action | Yes | Permanent |
| schema_migrations.version / applied_at | VARCHAR(255) / TIMESTAMPTZ | Which migration files have been applied, and when | Yes | Permanent |

## Personal data summary (RA 10173)

Personal data is limited to `users.full_name`, `users.email`, `feedback.submitter_name`, `feedback.submitter_email`, free text the submitter writes in `feedback.subject`/`description`, uploaded files, and `login_attempts.ip_address`. Passwords and email codes are stored only as hashes. Anonymous submissions store no name, and their email is never displayed to staff.
