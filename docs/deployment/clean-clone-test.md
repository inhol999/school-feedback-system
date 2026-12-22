# Clean-Clone Test

Print this page. The testing group follows `README.md → Setup from a clean clone` word for word on a machine that has never run this project. The authors watch and stay silent. Every question asked is written below and added to the README before the tester continues.

After signing, scan or photograph the page and save it as `docs/deployment/clean-clone-test-signed.jpg`.

```
CLEAN-CLONE TEST
Project tested            School Feedback and Suggestion System (Team ReneeGan)
Tested by (group)         ______________________
Machine / OS              ______________________
Node.js version           ______________________   (node -v)
Date                      ______________________
Reached a running server? Yes / No
/health showed {"status":"ok"}? Yes / No
Logged in as the administrator created in step 8? Yes / No

Questions asked of the authors:
  1. ________________________________________________
  2. ________________________________________________
  3. ________________________________________________

README lines changed as a result:
  1. ________________________________________________
  2. ________________________________________________
  3. ________________________________________________

Signature of tester       ______________________
```

## Rehearsal by the authors

Before handing over, the setup was rehearsed on a fresh clone in an empty Linux environment (Node.js 22, PostgreSQL 16, no previous files) following the README steps exactly. Result: `npm install` → `.env` from `.env.example` → `npm run db:migrate` (7 migrations applied) → `npm run create-admin` → `npm start` → `/health` returned `{"status":"ok"}` → administrator login succeeded. No README changes were needed for a local PostgreSQL database; the Supabase steps were checked against the Supabase dashboard while setting up a team member's laptop.
