# Round 2 — Critique-to-Change Log

**System:** School Feedback System  
**Live URL:** https://studentfeedback-beige-phi.vercel.app/  
**Round 1 Critique Items Received:** 4

| # | Critique Item (Summary) | Status | Action Taken / Technical Justification | PR / Evidence |
|---|---|---|---|---|
| 1 | **User Login (not just Admins/Staff):** Regular users should be able to log in to manage or view their own submissions. | Deferred *(or Implemented — update as needed)* | The current system prioritizes **anonymous student submissions** with reference-code tracking to protect student privacy and encourage honest feedback. Staff and admin authentication uses `express-session` with role-based access control. Adding full student accounts would require a new `users` role, registration/password-reset flows, and privacy review, so it is documented under Known Issues / future scope. | PR #1 (session & route access control) / PR #2 (staff dashboard) — *or link new PR if implemented* |
| 2 | **Photo Attachment for Feedback:** Users should be able to attach a photo when submitting feedback. | Deferred *(or Implemented — update as needed)* | Uploading user images requires secure file validation (MIME type/size limits), safe storage outside public routes (`private_uploads/` or object storage), and malware/abuse controls. To keep the serverless Vercel deployment stable without risking broken local uploads, this is deferred to post-Round 2 storage integration. | *Add PR link & screenshot if implemented; otherwise reference `README.md` Known issues* |
| 3 | **Email Delivery of Reference Code (via Gmail):** Reference codes should be emailed to the user instead of only being shown on the website, so users have a backup copy. | Deferred *(or Implemented — update as needed)* | Sending reference codes via Gmail requires SMTP/transactional email credentials and rate-limiting to prevent spam abuse. Additionally, collecting an email address introduces a privacy trade-off for anonymous feedback. It is noted as an optional enhancement (opt-in email copy) while the website currently displays the reference code immediately on submission. | PR #5 (public feedback submission form UI) — *or link new PR if implemented* |
| 4 | **Faculty System Feedback:** Faculty should be able to submit feedback about the system itself. | Deferred *(or Implemented — update as needed)* | The public submission form currently accepts feedback from any visitor, including faculty, and routes it into the admin reporting dashboard. Adding a dedicated faculty-only "System Feedback" category or internal portal route is noted as a low-risk enhancement for the next sprint. | PR #4 (admin reports & filtering) / PR #5 (submission form UI) |

---

## Summary of Decisions
* **Addressed / Verified in existing PRs:** Reference code display & submission UI (PR #5), admin filtering/reporting (PR #4), and session-based role protection (PR #1, PR #2).
* **Deferred to `README.md` Known Issues (if not built before code freeze):** Student/user login accounts, photo upload storage, opt-in Gmail reference-code delivery, and a dedicated faculty system-feedback category.