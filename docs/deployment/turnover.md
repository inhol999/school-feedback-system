# TURNOVER NOTE — School Feedback and Suggestion System

Written <date> by Team ReneeGan (BSIT 3E). Live site: https://studentfeedback-beige-phi.vercel.app

## 1. Accounts

| Account | Holder | What it controls | How to transfer |
|---|---|---|---|
| GitHub repository `jomaresantor14-source/school-feedback-system` | Santor, Jomare M. | Source code; pushes to `main` deploy to production | GitHub → repository **Settings → Collaborators** → add the new owner as Admin; or **Settings → General → Transfer ownership** |
| Vercel project | <name of holder> | Hosting, environment variables, logs, rollbacks | Vercel → project **Settings → General → Transfer Project** to the new owner's account or team |
| Supabase project | <name of holder> | Production PostgreSQL database | Supabase → **Organization → Team** → invite the new owner as **Owner**; or **Project Settings → General → Transfer project** to their organization |
| Gmail sender account | <name of holder> | Sends verification codes and status emails | Do not hand over the Gmail login. The new owner creates their own Gmail App Password and replaces `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (see section 2) |
| First administrator account in the app | <name of holder> | Assigns and resolves feedback, manages accounts | The new administrator gets an account through **Staff Accounts**; then deactivate the old one |
| Domain | None — the site uses Vercel's free `*.vercel.app` address | — | — |

## 2. Secrets

All secrets live **only** in Vercel → project → **Settings → Environment Variables** (Production and Preview) and in each developer's untracked local `.env`. None are in the repository.

| Secret | How to rotate, step by step |
|---|---|
| `DATABASE_URL` (contains the database password) | 1. Supabase → **Project Settings → Database → Reset database password**; use letters and numbers only. 2. Click **Connect → Session pooler**, copy the new URI, put the new password in it. 3. Vercel → Environment Variables → edit `DATABASE_URL` → Save. 4. Vercel → Deployments → latest → **⋯ → Redeploy**. 5. Open `/health` and expect `{"status":"ok"}`. 6. Tell developers to update their own `.env`. |
| `SESSION_SECRET` | 1. Run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. 2. Vercel → edit `SESSION_SECRET` → paste → Save. 3. Redeploy. Everyone is logged out once and any unused email codes stop working; users simply log in again or request a new code. |
| `SMTP_PASS` (Gmail App Password) | 1. Google Account → https://myaccount.google.com/apppasswords → delete the old App Password → create a new one. 2. Vercel → edit `SMTP_PASS` (16 letters, no spaces) → Save. 3. Redeploy. 4. Register a test account to confirm a code arrives. |
| Administrator passwords | The person runs **Profile → Change password**, or a maintainer runs `npm run set-password -- <email>` with the production `DATABASE_URL` in their `.env`. |

## 3. When it fails — check in this order

1. **Host status:** https://www.vercel-status.com and https://status.supabase.com. If either reports an incident, wait for it to clear.
2. **Is the database paused?** Supabase dashboard → the project. If it says **Paused**, click **Resume project** and wait 1–2 minutes.
3. **App logs:** Vercel → project → **Logs**, filter **Error**. Look for `Database connection failed`, `Health check failed`, `Idle PostgreSQL client error`, `SESSION_SECRET must be set`, `DATABASE_URL must be set`, or `Email delivery failed`.
4. **`/health`:** open https://studentfeedback-beige-phi.vercel.app/health. `{"status":"ok"}` means the app and the database work, so the fault is in one page. `{"status":"error"}` (503) means the app cannot reach the database → step 5. A Vercel error page means the app did not start → check that every variable in the README table is set, then redeploy.
5. **Database connection:** Supabase → **Logs → Postgres** and **Database → Connection pooling**. Check that `DATABASE_URL` in Vercel matches **Connect → Session pooler**, the password has no `@`, `#`, `/`, or `%`, and `PGSSL=true`.
6. **Recent change?** Vercel → **Deployments** → the previous working deployment → **⋯ → Instant Rollback**.

| Symptom | Likely cause |
|---|---|
| Every page logs you out, or every form returns 403 | `SESSION_SECRET` changed between deployments or missing; `NODE_ENV` not `production` |
| "We could not send the verification code" for everyone | Wrong or revoked `SMTP_PASS`, or `SMTP_USER` not a Gmail address |
| Email links point to the wrong site | `APP_URL` missing or wrong |
| `relation "users" does not exist` in logs | Migrations never ran on this database: run `npm run db:migrate` with the production `DATABASE_URL` |
| An attachment cannot be downloaded | Known issue: Vercel storage is temporary (see README → Known issues) |

## 4. Backups

The Supabase Free plan makes **no automatic backups**. Take one before every schema change and at least weekly.

**Backup command** (PostgreSQL client tools 15 or later; `DATABASE_URL` from Supabase → Connect → Session pooler):

```sh
pg_dump "$DATABASE_URL" --no-owner --no-privileges -Fc -f backup-YYYY-MM-DD.dump
```

**Where backups are kept:** <the group's private Google Drive folder "School Feedback Backups", owner: name>. Never in the GitHub repository — the dump contains personal data.

**Restore** (into an empty test database first, never straight over production):

```sh
pg_restore --no-owner --no-privileges -d "$TEST_DATABASE_URL" backup-YYYY-MM-DD.dump
```

**Last restore test:** <date, by whom, into which database, result>. Uploaded attachments are not in the database dump.

## 5. Known issues

See [README → Known issues](../../README.md#known-issues) and the deferred defects in [docs/testing/defect-log.md](../testing/defect-log.md).

## 6. Next steps for the next group

1. **Move attachments to Supabase Storage.** Files written to Vercel's disk do not last. Replace the disk write in `routes/feedback.js` (and the downloads in `routes/feedback.js` and `routes/user.js`) with a private Supabase Storage bucket.
2. **Keep the database awake and backed up.** Add a scheduled job (for example a GitHub Actions workflow every 3 days) that calls `/health`, and a weekly `pg_dump` to private storage, or move to a paid plan before real use.
3. **Add integration tests for the routes.** Today `npm test` covers only helper functions. Add tests that start the app against a test database and check login, submit, cross-account 404, and the department workflow on every pull request.
