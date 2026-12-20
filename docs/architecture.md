# Architecture — School Feedback and Suggestion System

## Request flow

```mermaid
flowchart LR
    B[Browser] -->|HTTPS request| A[app.js<br/>security headers, /health,<br/>session, CSRF]
    A --> M[middleware/auth.js<br/>requireLogin, requireRole]
    M --> R[routes/<br/>auth, feedback, user, staff]
    R --> L[lib/ — data and rules<br/>feedbackQueries, loginSecurity,<br/>authSecurity, mailer, storage]
    L --> D[config/db.js<br/>pg Pool]
    D -->|SQL| P[(PostgreSQL<br/>Supabase)]
    A -. session rows .-> P
    R -->|res.render| V[views/*.ejs<br/>+ partials]
    V -->|HTML| B
    R -->|send file| U[(UPLOAD_DIR<br/>private files)]
    L -->|SMTP| G[Gmail]
    B -->|CSS, JS, images| S[public/]
```

Plain-text version:

```
Browser ──HTTPS──> app.js ──> middleware/auth.js ──> routes/*.js ──> lib/*.js ──> config/db.js ──> PostgreSQL (Supabase)
   ^                 │                                   │                │
   │                 └─ sessions stored in PostgreSQL     │                └─> Gmail SMTP (lib/mailer.js)
   │                                                      ├─> views/*.ejs ──HTML──┐
   │                                                      └─> UPLOAD_DIR (private attachments)
   └──────────────────────────────────────────────────────────────────────────────┘
Browser ──> public/ (CSS, JS, images served directly)
```

There is no separate `models/` folder. The SQL that reads and writes records lives in `lib/feedbackQueries.js` and inside the route files, and every query goes through `config/db.js`, which is the only file that talks to PostgreSQL.

## What belongs in each folder

`app.js` builds the Express app: security headers, static files, the `/health` check, the PostgreSQL-backed session, CSRF checking, the four route groups, the 404 page, and the error handler; it starts the server only when run directly, and exports the app so Vercel can serve it. `config/` holds `db.js`, the single PostgreSQL connection pool and the helper that turns `?` placeholders into `$1, $2…`; nothing else opens a database connection. `middleware/` holds request guards that run before a route (logging in and checking the user's role). `routes/` holds one file per area of the site — `auth.js` (register, verify, login, logout, account management), `feedback.js` (submit, track, administrator and department workflows, attachments), `user.js` (registered-user dashboard, requests, profile), and `staff.js` (staff dashboard, reports, faculty profile); a route reads the request, checks permission, calls `lib/` or the database, and renders a view. `lib/` holds logic that does not depend on a single page: shared queries, password and lockout rules, email-code hashing, email sending, allowed-email checks, upload-folder rules, labels, and icons. `views/` holds the EJS templates, one per page, with shared header, sidebar, and status-badge pieces in `views/partials/`; views only display data and never query the database. `public/` holds files the browser downloads directly — stylesheets, client-side JavaScript, and images — and must never contain uploads. `database/migrations/` holds the numbered PostgreSQL files that `npm run db:migrate` applies in order (the older non-`POSTGRES_` files are from the MySQL version and are not applied). `scripts/` holds command-line tools for maintainers: migrate, create an administrator, reset a password, import from MySQL. `tests/` holds the automated unit tests, and `docs/` holds testing, deployment, and handover documents.
