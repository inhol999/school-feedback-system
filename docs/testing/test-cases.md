# Final Laboratory 1 — Test Cases & Traceability

**System Under Test:** School Feedback Platform (`http://localhost:3000`)  
**Test Accounts:** Public user (no login), Staff (`it@school.edu`)  
**Date:** December 20, 2026  

---

## Traceability List

| Req. | Requirement (short) | Priority | Test cases |
|---|---|---|---|
| FR-01 | Public user submits feedback with optional anonymity | Must | TC-01, TC-02, TC-03, TC-11, TC-12, TC-14, TC-16 |
| FR-02 | User tracks feedback status using a reference code | Must | TC-04, TC-05, TC-15 |
| FR-03 | Staff logs in, logs out, and views submitted feedback | Must | TC-06, TC-07, TC-10 |
| FR-04 | Staff updates submission status | Must | TC-09, TC-15 |
| NFR-01 | Only authenticated staff can access the dashboard | Must | TC-08, TC-10 |
| NFR-02 | System safely handles special characters and scripts (XSS) | Must | TC-13 |

---

## Test Case Table

| ID | Title | Category | Precondition | Steps | Expected result | Req. | AI | Actual | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-01 | Valid feedback submission | Functional | Logged out (Public user) | 1. Open `/` 2. Pick a Category, enter valid Subject and Details 3. Click **Submit feedback** | Status 302 → 200. Feedback is saved and a reference code is displayed. | FR-01 | - | Accepted and generated a reference code | Pass | `docs/evidence/TC-01-valid-submit.png` |
| TC-02 | Empty required message | Negative | Logged out (Public user) | 1. Open `/` 2. Remove `required` on Details in DevTools 3. Submit with blank Details | Status 400 or 422. Submission rejected and no row inserted. | FR-01 | - | Rejected with HTTP 400 in Network tab | Pass | `docs/evidence/TC-02-empty-message.png` |
| TC-03 | Details below minimum length (min-1) | Boundary | Logged out (Public user) | 1. Open `/` 2. Pick Category and Subject 3. Enter `"abcd"` (4 chars) in Details 4. Submit | Status 400 or 422. Validation error shown; no reference code created. | FR-01 | - | Status 302 → 200. Accepted `"abcd"` and created code `48E7-9D11-B879-BD60` | Fail DEF-001 | `docs/evidence/TC-03-min-minus-1.png` |
| TC-04 | Track valid submission | Functional | Public user; `48E7-9D11-B879-BD60` exists | 1. Open Track page 2. Enter `48E7-9D11-B879-BD60` 3. Submit | Displays feedback details and current status. | FR-02 | - | Displayed submission details and status | Pass | `docs/evidence/TC-04-track-valid.png` |
| TC-05 | Track invalid code | Negative | Public user | 1. Open Track page 2. Enter `0000-0000-0000-0000` 3. Submit | Displays a "not found" error message. | FR-02 | - | Showed a "not found" message | Pass | `docs/evidence/TC-05-track-invalid.png` |
| TC-06 | Staff login (valid credentials) | Functional | Logged out; `it@school.edu` exists | 1. Open `/staff/login` 2. Enter `it@school.edu` and valid password 3. Click **Log in** | Redirects to `/staff/dashboard` (200). | FR-03 | - | Logged in to `/staff/dashboard` | Pass | `docs/evidence/TC-06-staff-login.png` |
| TC-07 | Staff login (invalid password) | Negative | Logged out; `it@school.edu` exists | 1. Open `/staff/login` 2. Enter `it@school.edu` and wrong password 3. Click **Log in** | Login rejected with error message; remains on login page. | FR-03 | - | Rejected with login error | Pass | `docs/evidence/TC-07-login-invalid.png` |
| TC-08 | Unauthenticated dashboard access | Security | Logged out | 1. Navigate directly to `/staff/dashboard` | Redirects to login page (302 → `/staff/login`). | NFR-01 | - | Redirected 302 → login page | Pass | `docs/evidence/TC-08-unauth-access.png` |
| TC-09 | Staff update submission status | Functional | Logged in as `it@school.edu` (staff) | 1. Open `/staff/dashboard` 2. Open a submission 3. Attempt to change status from Pending | Control updates status and persists (200/302). | FR-04 | - | No UI control or action exists on `/staff/dashboard` to edit/change submission status | Fail DEF-002 | `docs/evidence/TC-09-staff-update.png` |
| TC-10 | Logout & session invalidation | Security | Logged in as `it@school.edu` (staff) | 1. Click **Log out** 2. Press Back or visit `/staff/dashboard` | Redirects to login (302 → `/staff/login`); session invalidated. | FR-03, NFR-01 | - | Redirected to login; dashboard inaccessible | Pass | `docs/evidence/TC-10-logout-session.png` |
| TC-11 | Public anonymous submission | Functional | Logged out (Public user) | 1. Open `/` 2. Toggle **Send anonymously** ON 3. Fill required fields and submit | Status 302 → 200. Accepted without name/email. | FR-01 | - | Accepted anonymously with reference code | Pass | `docs/evidence/TC-11-anonymous-submit.png` |
| TC-12 | Max-length boundary (5000 chars) | Boundary | Logged out (Public user) | 1. Open `/` 2. Type/paste 5000+ chars in Details 3. Submit | Input capped at 5000 characters or rejected by server. | FR-01 | - | Input capped at 5000 characters | Pass | `docs/evidence/TC-12-max-length.png` |
| TC-13 | XSS / special characters handling | Security | Logged out (Public user) | 1. Submit `<script>alert(1)</script> "test" & 'symbols'` 2. Track code `EDCC-60D0-CBFC-EDC3` | Escaped as plain text; no script popup executes. | NFR-02 | - | Displayed as plain text under "What you wrote"; no alert | Pass | `docs/evidence/TC-13-xss-handling.png` |
| TC-14 | Invalid email format | Negative | Logged out (Public user) | 1. Open `/` 2. Turn anonymous OFF 3. Enter `not-an-email` 4. Submit | Rejected with email validation error. | FR-01 | - | Rejected with validation error | Pass | `docs/evidence/TC-14-invalid-email.png` |
| TC-15 | Updated status reflected in tracking | Functional | Staff updated status in TC-09 | 1. Open Track page 2. Enter updated reference code 3. Check status | Public tracking page displays the updated status from TC-09. | FR-02, FR-04 | - | Cannot execute because TC-09 lacks status update controls | Blocked (DEF-002) | N/A |
| TC-16 | Keyboard-only form submission | Accessibility | Logged out (Public user) | 1. Open `/` 2. Use only `Tab`, `Shift+Tab`, and `Enter` to fill and submit the form | Focus outline is always visible and form submits without a mouse. | FR-01 | - | Focus outline visible; form submitted using keyboard only | Pass | `docs/evidence/TC-16-keyboard-access.png` |