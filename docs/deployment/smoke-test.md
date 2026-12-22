# Smoke Test — live site

URL: **https://studentfeedback-beige-phi.vercel.app**
Run after every production deployment. Use invented data only. Save each screenshot in `docs/deployment/img/smoke/` with the name shown.

Deployment tested: commit `<hash>` · Date `<date, time>` · Tester `<name>` · Browser `<Chrome version, OS>`

## curl checks

Run in a terminal (PowerShell: type `curl.exe`, not `curl`). Paste the full output under each command.

### 1. Health check

```sh
curl -i https://studentfeedback-beige-phi.vercel.app/health
```

Expected: `HTTP/2 200` and body `{"status":"ok"}`.

```
<paste output here>
```

### 2. Protected page without logging in

```sh
curl -i https://studentfeedback-beige-phi.vercel.app/user/dashboard
```

Expected: `HTTP/2 302` and `location: /auth/login`.

```
<paste output here>
```

## Browser checks

| # | Check | Steps | Expected | Actual | Pass? | Screenshot |
|---|---|---|---|---|---|---|
| 1 | Register a fresh account | Private window → **Create account** → Full name "Smoke Test <date>", email `<a CSPC test address you can read>`, password 12+ chars → **Create account** → enter the emailed code → **Verify email** | Account created; "Your CSPC email has been verified" message; no error page | | | `smoke/1-register.png` |
| 2 | Log in | **Log in** with that account | Lands on **/user/dashboard** with "Welcome, Smoke" | | | `smoke/2-login.png` |
| 3 | Do the main task | **Submit feedback** → Type "Concern", Category "Other", Subject "Smoke test <date>", Details "Deployment check, please ignore." → **Submit** | "Thank you. Your feedback is in." with a tracking number | | | `smoke/3-submit.png` |
| 4 | Privileged role acts on that record | New private window → log in as the administrator → **Pending Feedback** → open "Smoke test <date>" → assign to **Administration** with remark "Smoke test" → **Assign** → OK. Back in the first window, reload the request | Administrator sees "Assigned to Administration." The first user's request now shows status **Assigned** | | | `smoke/4-admin-assign.png`, `smoke/4-user-sees-change.png` |
| 5 | Log out; reopen a protected page | First window → **Log out** → type `/user/dashboard` in the address bar | Redirected to **/auth/login** | | | `smoke/5-logout-redirect.png` |

After the test: as administrator, open the smoke-test submission and **Approve & Resolve** it with remark "Smoke test — closed", and deactivate the smoke-test account in **Staff Accounts** if it is no longer needed.

## Pre-check done before this deployment (for reference)

On 2026-12-20, before the `/health` route was deployed, the live site was opened in a browser:

| Check | Result |
|---|---|
| `/user/dashboard` while logged out | Redirected to `/auth/login` over HTTPS ✔ |
| `/health` | 404 "Page not found" — expected, because the route is added in this release. Must return 200 after deploying. |
