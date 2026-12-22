# Round 2 — Critique-to-Change Log

**System:** School Feedback and Suggestion System  
**Repository:** https://github.com/jomaresantor14-source/school-feedback-system  
**Live URL:** https://studentfeedback-beige-phi.vercel.app  
**Basis:** Current repository files and the four Round 1 items recorded in the previous critique-to-change document.

> **Before submission:** Add the exact GitHub issue URL and merged pull-request URL for each row. The uploaded repository does not contain the corresponding issue links or enough information to verify the PR numbers. Do not leave the bracketed fields in the final submission.

| # | Round 1 critique | Issue link | What changed / current status | Evidence |
|---|---|---|---|---|
| C-01 | Regular users/students should be able to log in and manage or view their own submissions. | [Add the actual GitHub issue URL] | **Implemented.** Users can register with a CSPC email, verify their email, log in, and view their own submissions through the user dashboard. The user routes restrict request details and attachments to the owner. | [Add merged PR URL]. Code: `routes/auth.js`, `routes/user.js`, `middleware/auth.js`. Existing screenshots: `docs/deployment/img/01-register.png`, `03-login.png`, and `06-user-dashboard.png`. |
| C-02 | Users should be able to attach a photo to feedback. | [Add the actual GitHub issue URL] | **Implemented with a deployment limitation.** The form accepts up to five supporting files, including PNG, JPEG, WebP, PDF, TXT, and DOCX. Uploads are stored outside the public folder. However, the current Vercel disk is temporary, so attachments may fail or disappear after an instance restarts. This limitation remains in the README Known issues; durable object storage is still needed. | [Add merged PR URL]. Code: `routes/feedback.js`, `lib/storage.js`, and `views/submit-feedback.ejs`. Existing form screenshot: `docs/deployment/img/04-submit.png`. README → Known issues. |
| C-03 | The reference/tracking code should be emailed to the submitter. | [Add the actual GitHub issue URL] | **Implemented.** After submission, the system sends a confirmation email containing the tracking information. Registered users receive updates through their account email and dashboard notifications. Anonymous submitters receive the confirmation at the email address they provide. Delivery still depends on valid SMTP settings. | [Add merged PR URL]. Code: `routes/feedback.js`, `lib/mailer.js`, and `lib/feedbackNotifications.js`. Existing screenshots: `docs/deployment/img/05-submitted.png`, `18-anon-submitted.png`. |
| C-04 | Faculty should be able to submit feedback about the system itself. | [Add the actual GitHub issue URL] | **Partly addressed.** Faculty can use the feedback submission form, and the system supports Feedback, Concern, and Suggestion submission types. However, there is no separate faculty-only system-feedback page or category. A dedicated option can be considered in a later update. | [Add merged PR URL]. Code: `views/submit-feedback.ejs`, `routes/feedback.js`, and `routes/staff.js`. Existing submission-form screenshot: `docs/deployment/img/04-submit.png`. |

## Summary

- **C-01:** Implemented — registered users can log in and manage their own submissions.
- **C-02:** Implemented with a known limitation — file upload exists, but durable storage on Vercel is not yet provided.
- **C-03:** Implemented — submission confirmation and status emails are supported when SMTP is configured.
- **C-04:** Partly addressed — faculty can submit through the general form, but a separate faculty system-feedback option is not available.

The automated test suite was run against the uploaded repository with `npm test`: **9 tests passed and 0 failed**. This is evidence for the automated unit tests only; it does not replace the manual screenshots or merged PR links required for each critique item.

