# Deployment Record — School Feedback and Suggestion System

## Host check (Part B, step 1)

| Check | Answer for this project | Checked by / date |
|---|---|---|
| Free use lasts until Week 18 | Vercel Hobby and Supabase Free have no end date. Supabase pauses a Free project after about one week with little database activity; open the site every few days and before the defence | <name>, <date> |
| Managed database the host can reach | Supabase PostgreSQL, Session pooler (`aws-…pooler.supabase.com:5432`), TLS on (`PGSSL=true`) | |
| Sign-up without a credit card | Yes for both (GitHub sign-in) | |
| Sleeps when idle? | Vercel functions cold-start in a few seconds after idle time; the Supabase project pauses after ~7 days idle (Resume project in the dashboard restores it with its data) | |
| Readable logs | Vercel → Logs (runtime); Supabase → Logs → Postgres | |
| Automatic HTTPS | Yes, Vercel issues the certificate for `*.vercel.app` | |

## Deployments

Copy the block for each deployment to production. Newest at the top.

```
DEPLOYMENT 2
Date      <date, time>                By <name>
Commit    <hash> (main)
Target    Vercel / studentfeedback (https://studentfeedback-beige-phi.vercel.app)
Changes   PR <#> lab3-deployment: /health route, engines >=20, DEF-001 (database
          disconnect no longer crashes the server), DEF-002 (GET /auth/logout removed),
          README and docs/
Schema    None (no new migration)
Smoke     /health 200 · login OK · main task OK · privileged action OK · logout redirect OK
Rollback  Vercel → Deployments → previous Production deployment → ⋯ → Instant Rollback
```

```
DEPLOYMENT 1
Date      <date of the first production deployment>   By <name>
Commit    <hash> (main)
Target    Vercel / studentfeedback (https://studentfeedback-beige-phi.vercel.app)
Changes   First production release on Vercel + Supabase
Schema    applied database/migrations/POSTGRES_001 … POSTGRES_007 with npm run db:migrate
Smoke     protected page → /auth/login OK (no /health route yet)
Rollback  Not applicable (first release)
```

## Environment variables set in Vercel (names only — never values)

| Variable | Set in Production | Set in Preview |
|---|---|---|
| NODE_ENV=production | ☐ | ☐ |
| DATABASE_URL | ☐ | ☐ |
| PGSSL=true | ☐ | ☐ |
| SESSION_SECRET (new, from crypto.randomBytes) | ☐ | ☐ |
| APP_URL | ☐ | ☐ |
| SMTP_HOST, SMTP_PORT, SMTP_SECURE | ☐ | ☐ |
| SMTP_USER, SMTP_PASS, MAIL_FROM | ☐ | ☐ |
| DB_POOL_SIZE (optional) | ☐ | ☐ |
