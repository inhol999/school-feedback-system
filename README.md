# School Feedback and Suggestion System

<<<<<<< HEAD
A responsive request and feedback portal built with Node.js, Express, EJS, and PostgreSQL. Registered users can submit requests, attach evidence, and track updates. Requests are automatically routed to the responsible department based on their selected category.
=======
A web portal where CSPC students and teachers submit feedback, concerns, and suggestions, attach evidence, and follow each submission from **Pending** to **Resolved**. School staff receive the submissions in department inboxes, act on them, and report back to an administrator, who assigns, reviews, and closes them.
>>>>>>> 05a33778b3c40926902906274babc25579081d42

**Who uses it**

<<<<<<< HEAD
- CSPC-only user registration with email verification, secure login/logout, profile and password management
- User dashboard with request history, tracking numbers, notifications, and status polling
- Anonymous requests accept any valid email, collect no name, and receive separate tracking and reference numbers
- Request attachments (PDF, PNG, JPEG, WebP, TXT, DOCX; maximum five files, 8 MB each)
- Private attachment downloads with account/department authorization
- Email confirmations and status notifications through Gmail SMTP
- Category-based department routing, role-scoped inboxes, request review, account management, and reporting
- Email notifications to active department administrators when a request is routed
- PostgreSQL schema migrations, indexes, constraints, persistent sessions, and login throttling
=======
| User | What they do |
|---|---|
| Registered user (student or teacher, `@my.cspc.edu.ph`) | Submits feedback, attaches files, tracks status, receives notifications |
| Anonymous visitor | Submits feedback without a name and tracks it with a reference number |
| Department staff (IT, Guidance, Student Services, Administrative, Department Head, Faculty) | Works on feedback assigned to their department and reports the action taken |
| Administrator | Assigns feedback to departments, reviews staff reports, resolves or returns feedback, manages accounts |
| Institutional management | Views the school-wide overview and reports |
>>>>>>> 05a33778b3c40926902906274babc25579081d42

**Team ReneeGan — BSIT 3E**

| Name | Primary responsibility |
|---|---|
| Santor, Jomare M. | Backend, routes, and business logic |
| Laurza, Eddbert R. | Frontend pages, forms, and UI |
| Imperial, Benedic | Database setup, authentication, and testing |

## Live URL

**https://studentfeedback-beige-phi.vercel.app**

Health check: https://studentfeedback-beige-phi.vercel.app/health returns `{"status":"ok"}` when the app can reach the database.

Demo accounts are given to the panel in the printed brief. They are never written in this repository.

## Technology

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 or later |
| Web framework | Express 5 |
| Views | EJS templates, plain CSS, small vanilla JavaScript |
| Database | PostgreSQL 15+ (Supabase in production) through `pg` |
| Sessions | `express-session` stored in PostgreSQL (`user_sessions` table) through `connect-pg-simple` |
| Passwords | bcrypt |
| Uploads | multer (memory), saved to a private directory outside `public/` |
| Email | nodemailer with Gmail SMTP |
| Hosting | Vercel (app) + Supabase (managed PostgreSQL) |
| Tests | Node.js built-in test runner (`node --test`) |

## Setup from a clean clone

You need: **Node.js 20 or later**, **Git**, a **PostgreSQL database** (a free Supabase project works), and a **Gmail account with an App Password** if you want registration emails to arrive.

1. Clone the repository and enter the folder.

   ```sh
   git clone [https://github.com/jomaresantor14-source/school-feedback-system.git](https://github.com/jomaresantor14-source/school-feedback-system.git)
   cd school-feedback-system
   ```

2. Install the packages.

   ```sh
   npm install
   ```

3. Create your environment file from the template.

- Windows PowerShell: `Copy-Item .env.example .env`
- macOS / Linux / Git Bash: `cp .env.example .env`

4. Create a database. With Supabase:
1. Go to https://supabase.com, sign in, and click **New project**. Choose a database password made of **letters and numbers only** and write it down. Leave **Enable Data API** unchecked.
  2. When the project is ready, click **Connect** → **Direct** (connection string) → **Session pooler**, and copy the URI.
  3. Replace `[YOUR-PASSWORD]` in the URI with your database password (remove the brackets).

   With a local PostgreSQL instead, use `postgresql://<user>:<password>@localhost:5432/<database>` and set `PGSSL=false`.

5. Open `.env` and fill in at least these two lines (no spaces around `=`):

   ```env
   DATABASE_URL=<the URI from step 4>
   SESSION_SECRET=<output of the command below>
   ```

   Generate the session secret with:

   ```sh
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

6. (Optional, needed for registration) Fill in the Gmail settings in `.env`. Create the App Password at https://myaccount.google.com/apppasswords (2-Step Verification must be on) and paste its 16 letters **without spaces**:

   ```env
   SMTP_USER=<your Gmail address>
   SMTP_PASS=<16-letter App Password>
   MAIL_FROM=<the same Gmail address>
   ```

   Without these, the app still runs, but registration shows "We could not send the verification code" because new users cannot receive their code.

7. Create the tables.

   ```sh
   npm run db:migrate
   ```

   The output should list `Applied POSTGRES_001_initial.sql` through `POSTGRES_007_account_lockout_policy.sql` and must not contain `failed`.

8. Create the first administrator. You type the password twice; nothing appears on screen while you type. It must be at least 12 characters. Type it rather than pasting it, then press **Enter**.

   ```sh
   npm run create-admin -- admin1@my.cspc.edu.ph "Admin Test"
   ```

9. Start the server.

   ```sh
   npm start
   ```

   The terminal shows `Server running at http://localhost:3000` and `Connected to PostgreSQL database.`

<<<<<<< HEAD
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
=======
10. Open http://localhost:3000/health (shows `{"status":"ok"}`), then http://localhost:3000/auth/login and log in with the administrator from step 8.
>>>>>>> 05a33778b3c40926902906274babc25579081d42

Stop the server with **Ctrl + C**. After any change to `.env`, stop and start the server again.

## Environment variables

Copy `.env.example` to `.env` for local work. In production, set these in **Vercel → Project → Settings → Environment Variables**. Never commit `.env`.

| Variable | Required | Example / default | Purpose |
|---|---|---|---|
| `NODE_ENV` | Yes | `development` locally, `production` on Vercel | Turns on secure cookies and HSTS in production |
| `PORT` | No | `3000` | Local HTTP port. The app always reads `process.env.PORT`; Vercel does not need it |
| `DATABASE_URL` | Yes | `postgresql://user:pass@host:5432/postgres` | PostgreSQL connection string |
| `PGSSL` | Yes for Supabase | `true` | Use TLS to the database |
| `DB_POOL_SIZE` | No | `10` | Maximum database connections per instance |
| `SESSION_SECRET` | Yes | 96 hex characters | Signs session cookies and hashes email codes. At least 32 characters or the app refuses to start |
| `TRUST_PROXY` | No | `false` | Set `true` behind a reverse proxy. Turned on automatically on Vercel |
| `UPLOAD_DIR` | No | `private_uploads/` | Private folder for attachments; must be outside `public/` |
| `APP_URL` | Yes in production | `https://studentfeedback-beige-phi.vercel.app` | Base URL used in email links |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | For email | `smtp.gmail.com` / `587` / `false` | Gmail SMTP server |
| `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM` | For email | Gmail address / App Password / same Gmail | Account that sends verification and status emails |
| `LEGACY_DB_*` | No | — | Only for importing the old MySQL database (`npm run db:migrate:mysql`) |

Vercel also sets `VERCEL`, `VERCEL_ENV`, `VERCEL_URL`, and `VERCEL_PROJECT_PRODUCTION_URL` automatically; do not set them yourself.

## Database

- **Engine:** PostgreSQL. Production uses a Supabase Free project.
- **Schema:** the SQL files in `database/migrations/` (`POSTGRES_001` … `POSTGRES_007`). `npm run db:migrate` applies the ones not yet listed in the `schema_migrations` table, in order, so it is safe to run again.
- **Seed data:** the first migration inserts the 6 departments, 6 categories, and 7 statuses. It creates no user accounts.
- **Tables:** `users`, `feedback`, `feedback_attachments`, `feedback_history`, `feedback_assignment_history`, `user_notifications`, `departments`, `categories`, `statuses`, `login_attempts`, `user_sessions`, `schema_migrations`. Column-by-column documentation is in [docs/schema.md](docs/schema.md).
- **Promote an account:** register it through the site, then in the Supabase SQL Editor run, for example, `UPDATE users SET role = 'it_staff', department_id = 1 WHERE email = 'it1@my.cspc.edu.ph';` An administrator can also do this in **Staff Accounts**.
- **Reset a password:** `npm run set-password -- <email>` (uses the `DATABASE_URL` in your `.env`).

## Routes

| Method | Route | Who | Purpose |
|---|---|---|---|
| GET | `/` | Everyone | Home page with totals |
| GET | `/health` | Everyone | `{"status":"ok"}` when the database answers; 503 otherwise |
| GET, POST | `/feedback/submit` | Everyone | Submit feedback (anonymous when logged out) |
| GET | `/feedback/submitted` | Submitter | Confirmation with tracking (and reference) number |
| GET, POST | `/feedback/track` | Everyone | Track by tracking or reference number |
| GET, POST | `/auth/register` | Logged out | Create a `@my.cspc.edu.ph` account |
| GET, POST | `/auth/verify`, POST `/auth/verify/resend` | New user | Enter or resend the 6-digit email code |
| GET, POST | `/auth/login` | Logged out | Log in |
| POST | `/auth/logout` | Logged in | Log out (POST only, with CSRF token) |
| GET, POST | `/auth/create-staff` | Administrator | List, create, edit, activate, and deactivate accounts |
| GET | `/user/dashboard` | Registered user | Own submissions and notifications |
| GET | `/user/requests/:id` | Registered user (owner) | Detail of one own submission |
| GET | `/user/attachments/:id` | Registered user (owner) | Download own attachment |
| GET, POST | `/user/profile`, POST `/user/profile/password` | Registered user | Edit profile and password |
| GET | `/staff/dashboard` | All staff | Staff home |
| GET | `/staff/reports` | Administrator, management, department staff | Reports and analytics |
| GET, POST | `/staff/profile`, POST `/staff/profile/password` | Faculty | Edit profile and password |
| GET | `/feedback/admin`, `/feedback/pending`, `/feedback/assign`, `/feedback/in-progress`, `/feedback/review`, `/feedback/resolutions` | Administrator | Administrator queues |
| POST | `/feedback/view/:id/assign`, `/feedback/view/:id/review` | Administrator | Assign to a department; resolve or return |
| GET | `/feedback/department-inbox`, `/feedback/department-history` | Department staff | Department queue and history |
| GET | `/feedback/view/:id` | Administrator, management, staff of the assigned department | Feedback detail |
| POST | `/feedback/view/:id/status`, `/feedback/view/:id/report` | Department staff (and administrator for status) | Change status; submit action report |
| GET | `/feedback/attachments/:id` | Same as `/feedback/view/:id` | Download attachment |
| GET | `/feedback/management` | Institutional management, administrator | School-wide overview |

## Testing

```sh
npm test
```

Runs the unit tests in `tests/` with the Node.js test runner (email-domain rules, verification codes, lockout policy, email-link URLs). They need no database. Expected result: `# pass 9`, `# fail 0`.

Manual test cases, the defect log, and the triage exercise are in [docs/testing/](docs/testing/). The deployment smoke test is in [docs/deployment/smoke-test.md](docs/deployment/smoke-test.md).

## Deployment

| Item | Value |
|---|---|
| App host | Vercel (Hobby plan), project connected to this GitHub repository, branch `main` |
| Database | Supabase PostgreSQL (Free plan), Session pooler connection |
| Build | Vercel zero-config Node.js: installs with `npm install` and serves the Express app exported by `app.js`. Locally: `npm ci` then `npm start` |
| Deploy | Every push or merged pull request to `main` deploys automatically to production |

**First deployment**

1. Create the Supabase project (Setup step 4) and copy its Session pooler URI.
2. From your laptop, with that URI as `DATABASE_URL` in `.env`, run `npm run db:migrate` once, then `npm run create-admin -- <email> "<name>"`.
3. In Vercel: **Add New → Project → Import** this repository.
4. Before clicking **Deploy**, open **Environment Variables** and add every variable from the table above with real values: `NODE_ENV=production`, `PGSSL=true`, `APP_URL=https://<your-project>.vercel.app`, a newly generated `SESSION_SECRET`, `DATABASE_URL`, and the SMTP values.
5. Click **Deploy**. Open the **Logs** tab first, then the URL, and check `/health`.

**Applying a schema change**

1. Add a new file `database/migrations/POSTGRES_008_<name>.sql`. Never edit a file that has already been applied.
2. Merge it to `main` through a pull request.
3. From a laptop whose `.env` points at the production `DATABASE_URL`, run `npm run db:migrate`. It applies only the new file.
4. Check `/health` and the page that uses the change.

**Reading logs**

Vercel → project → **Logs** (runtime logs; filter by **Error**). Errors from the app start with phrases such as `Database connection failed:`, `Idle PostgreSQL client error:`, `Email delivery failed:`, or `Health check failed:`. Database-side logs: Supabase → **Logs → Postgres**.

**Rolling back**

Vercel → project → **Deployments** → find the last deployment that worked → **⋯** → **Instant Rollback** (or **Promote to Production**). This changes the code only; it does not undo a database migration. If a migration must be undone, write a new migration that reverses it.

## Known issues

*Last updated for Round 2 (Lab 1.4 — December 22, 2026).*

- **Attachments on Vercel are not durable.** Uploaded files are written to the server's disk (`UPLOAD_DIR`). Vercel's disk is temporary and read-only outside `/tmp`, so on the live site an upload may fail or a file may disappear after the instance restarts. Locally it works. Fix planned: store attachments in Supabase Storage. Until then, tell users to keep their own copy of anything they attach.
- **Free database pauses after a week without activity.** Supabase pauses Free projects after about seven days of low activity. Open the site at least every few days before the defence; if it is paused, Supabase → project → **Resume project**.
- **No automatic backups on the Free plan.** See the backup command in [docs/deployment/turnover.md](docs/deployment/turnover.md).
- **Cold start.** The first request after the site has been idle can take a few seconds on Vercel.
- **Subject accepts one character.** The subject and details fields have a maximum length but no minimum. Deferred: low impact.
- **Registration needs working Gmail settings.** If `SMTP_USER`/`SMTP_PASS` are wrong, new users cannot register; existing users can still log in.

## AI-use disclosure

This project was developed with the help of ChatGPT, Claude (Anthropic), and GitHub Copilot. The tools were used to refactor the application from MySQL to PostgreSQL, design page templates and styling, generate and review security features (email verification, account lockout, CSRF protection), run test scenarios against a local copy of the database, find and fix defects (DEF-001 database-disconnect crash, DEF-002 GET logout), add the `/health` route, and draft this README and the documents in `docs/`. Every AI-generated change was reviewed by the team, tested with the manual test cases in `docs/testing/test-cases.md`, and merged through a pull request. The team remains responsible for understanding and maintaining the code. Entries are recorded in the AI-Assisted Development Log.

## Licence

MIT. See [LICENSE](LICENSE).
