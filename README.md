# School Feedback and Suggestion System

A responsive request and feedback portal built with Node.js, Express, EJS, and PostgreSQL. Registered users can submit requests, attach evidence, and track updates. Requests are automatically routed to the responsible department based on their selected category.

## Features

- CSPC-only user registration with email verification, secure login/logout, profile and password management
- User dashboard with request history, tracking numbers, notifications, and status polling
- Anonymous requests accept any valid email, collect no name, and receive separate tracking and reference numbers
- Request attachments (PDF, PNG, JPEG, WebP, TXT, DOCX; maximum five files, 8 MB each)
- Private attachment downloads with account/department authorization
- Email confirmations and status notifications through Gmail SMTP
- Category-based department routing, role-scoped inboxes, request review, account management, and reporting
- Email notifications to active department administrators when a request is routed
- PostgreSQL schema migrations, indexes, constraints, persistent sessions, and login throttling

## Requirements

- Node.js 18 or later
- A PostgreSQL database (Supabase PostgreSQL is supported)
- Gmail SMTP credentials if email delivery is required
- MySQL access only if migrating data from the previous MySQL installation

## Setup

1. Install packages:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env`. Set `DATABASE_URL` to the PostgreSQL connection string from Supabase or your PostgreSQL provider. Keep credentials and the `.env` file private.

3. Configure the database and session:

   ```env
   DATABASE_URL=postgresql://<user>:<password>@<host>:5432/<database>?sslmode=require
   PGSSL=true
   SESSION_SECRET=<at-least-32-random-characters>
   ```

   Set a persistent session secret in every environment; the application will not start without one, so form sessions remain valid across server restarts. Supabase connection pooler or direct connection strings are supported. Keep SSL enabled for hosted databases. Generate a session secret with:

   ```sh
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

4. Apply the PostgreSQL migrations:

   ```sh
   npm run db:migrate
   ```

5. If starting with an empty database, create the first administrator interactively. The password is entered without terminal echo:

   ```sh
   npm run create-admin -- admin@example.com "School Administrator"
   ```

   If migrating an existing MySQL installation, migrate its accounts and requests instead (see below); that source database should already contain its administrator account.

6. Configure Gmail SMTP for email delivery:

   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=<gmail-address>
   SMTP_PASS=<gmail-app-password>
   MAIL_FROM=<gmail-address>
   APP_URL=https://your-public-hostname
   ```

   Use a Gmail App Password where required. Set `MAIL_FROM` to the authenticated `SMTP_USER` address; Gmail may reject unverified sender addresses. If they differ, the app uses `SMTP_USER` as the sender. `APP_URL` must be the public HTTPS application URL so email tracking links are correct. Emails never attach uploaded files. Regular account requests include only the tracking number; anonymous requests also include their separate anonymous reference number. Email send failures are reported in the interface and logged; the request and tracking number remain saved.

7. Start the server:

   ```sh
   npm start
   ```

   Open `http://localhost:3000`.

## Test accounts

This repository does not contain bundled test-account usernames or passwords. Account passwords are bcrypt hashes and cannot be recovered from the database. Create test accounts through the application's administrator interface or use the account-management scripts:

- Test administrator configured in the database:
  - Username: `admin@school.edu`
  - Password: not available in the repository; set one with `npm run set-password -- admin@school.edu`
- Create an administrator: `npm run create-admin -- <email> "<full name>"`
- Create staff accounts through `/auth/create-staff` after signing in as an administrator
- Change an existing account password: `npm run set-password -- <email>`

Test credentials are environment-specific and should be kept out of source control. Do not use a production account password for local or preview testing.

## Category routing

The routing migration uses the categories and departments already seeded by the application:

| Category | Automatically assigned department |
|---|---|
| Academic | Academic Department |
| Facilities | Facilities Department |
| Internet and Technology | IT Department |
| Teaching | Academic Department |
| Student Services | Student Services |
| Other | Administration |

The Guidance Office remains an existing department, but no current category is named for it. Add a category and its explicit mapping in both PostgreSQL migrations and `lib/categoryRouting.js` before routing requests there. The database stores this relationship, backfills existing requests, and enforces that a request's department always matches its category.

## Migrate data from MySQL

The PostgreSQL migrations create the schema and seed the standard departments, categories, and statuses. To preserve data in an existing MySQL database, set these additional environment variables in the local, untracked `.env` file:

```env
LEGACY_DB_HOST=<mysql-host>
LEGACY_DB_PORT=3306
LEGACY_DB_USER=<mysql-user>
LEGACY_DB_PASSWORD=<mysql-password>
LEGACY_DB_NAME=<mysql-database>
```

Then run:

```sh
npm run db:migrate
npm run db:migrate:mysql
```

The importer copies departments, categories, statuses, users, feedback, and both history tables in a transaction, preserves IDs and relationships, and advances PostgreSQL identity sequences. Review its row-count output before switching traffic. Keep a verified backup of the MySQL database until migration checks are complete.

## Configuration and operations

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port (default `3000`) |
| `DATABASE_URL` | PostgreSQL/Supabase connection string |
| `PGSSL` | Set to `true` when the provider requires an explicit TLS connection |
| `DB_POOL_SIZE` | PostgreSQL pool size (default `10`) |
| `SESSION_SECRET` | Persistent session signing key; required in every environment |
| `TRUST_PROXY` | Set to `true` behind a trusted reverse proxy; automatically enabled on Vercel |
| `UPLOAD_DIR` | Private durable file-storage directory (default `private_uploads/`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Gmail SMTP server settings |
| `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | SMTP account and sender; configure through environment variables |
| `APP_URL` | Public base URL used in email tracking links |

### Vercel and Supabase production settings

The application uses its own `users` table, bcrypt password hashes, PostgreSQL-backed sessions, and five-minute, six-digit email verification codes. Codes are HMAC-hashed with `SESSION_SECRET` before storage, expire after five minutes, and are limited to five guesses per issuance. It does **not** use Supabase Auth or its browser API, so Supabase Auth Site URL, redirect allowlists, `SUPABASE_URL`, anon keys, and service-role keys are not part of this login flow. Do not put database credentials or service-role keys in browser code.

In Vercel, set these values for Production (and Preview if you test preview deployments):

- `DATABASE_URL`: the Supabase PostgreSQL connection string; use the Supabase connection pooler for serverless deployments when appropriate.
- `PGSSL=true`
- `SESSION_SECRET`: a persistent random secret of at least 32 characters. Keep the same value between deployments.
- `APP_URL`: the canonical public HTTPS URL (for example, `https://studentfeedback-beige-phi.vercel.app`). Set the Preview value to the preview site's URL if preview verification links should return to that deployment. If unset, the app uses Vercel's deployment URL variables; it never uses localhost in production.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`: configure Gmail delivery for account verification and notifications.

Login failures are counted per account in PostgreSQL across devices; the tenth consecutive wrong password locks the account for ten minutes. Successful login clears the counter. The migration enables RLS on the users, login-attempt, and session tables without client policies; the server must connect as the database owner/privileged backend role, never from browser code.

Run the PostgreSQL migrations against the same Supabase project referenced by `DATABASE_URL`. The server-side PostgreSQL role must be allowed to read and write the application tables; Supabase Auth redirect settings and RLS policies do not configure this custom Express authentication flow. No cross-origin browser API calls are used, so CORS configuration is not required.

Uploaded files are stored outside the static web root and are never served without an authorization check. For production, mount `UPLOAD_DIR` on durable, access-controlled storage and back it up. Use HTTPS, restrict database and SMTP credentials, and configure the hosting platform's secret manager instead of committing `.env`.

## Routes

| Page | Route |
|---|---|
| Home | `/` |
| Submit request | `/feedback/submit` |
| Track by tracking or reference number | `/feedback/track` |
| Register / sign in | `/auth/register`, `/auth/login` |
| User dashboard / profile | `/user/dashboard`, `/user/profile` |
| Staff dashboard | `/staff/dashboard` |
| Administrator review | `/feedback/admin` |
| Account management | `/auth/create-staff` |

## Maintenance

- Change an existing account's password securely: `npm run set-password -- <email>`
- Apply future PostgreSQL migrations with `npm run db:migrate`
- Keep `.env`, private uploads, and database backups out of version control.

No Supabase project, Gmail account, or legacy MySQL credentials are bundled with the repository. Configure those through local environment variables before database migration or end-to-end email delivery tests.
