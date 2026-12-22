# Defect Log

## Summary Table

| ID | Title | Severity | Priority | Status | Assigned |
|---|---|---|---|---|---|
| DEF-002 | Staff dashboard lacks UI/action to update submission status | Major | P1 | Open | J. Dela Cruz |
| DEF-001 | Server accepts feedback details shorter than minimum length (`"abcd"`) | Minor | P2 | Open | M. Santos |

---

## DEF-002

| Field | Detail |
|---|---|
| **ID** | DEF-002 |
| **Title** | Staff dashboard lacks UI/action to update submission status |
| **Found by** | QA Tester, December 20, 2026 |
| **Build** | local dev (`localhost:3000`) |
| **Environment** | Chrome, Windows |

**STEPS TO REPRODUCE**
1. Log in as staff (`it@school.edu`) at `http://localhost:3000/staff/login`.
2. Navigate to `/staff/dashboard` and open a submitted feedback entry.
3. Look for a dropdown, button, or edit action to change its status.

**ACTUAL**  
There is no UI control or implemented action to modify a submission's status (Pending → Under Review → In Progress → Resolved), which also blocks TC-15.

**EXPECTED**  
Staff can update a submission's status, and the updated status persists and displays on the public Track page.

| Field | Detail |
|---|---|
| **Severity** | Major (main staff workflow fails; no workaround) |
| **Priority** | P1 (blocks showcase and blocks TC-15) |
| **Traces to** | FR-04, TC-09, TC-15 |
| **Evidence** | `docs/evidence/TC-09-staff-update.png` |
| **Assigned** | J. Dela Cruz |
| **Status** | Open |
| **Retest** | December 20, 2026, Pending fix, QA Tester |

---

## DEF-001

| Field | Detail |
|---|---|
| **ID** | DEF-001 |
| **Title** | Server accepts feedback details shorter than minimum length (`"abcd"`) |
| **Found by** | QA Tester, December 20, 2026 |
| **Build** | local dev (`localhost:3000`) |
| **Environment** | Chrome, Windows |

**STEPS TO REPRODUCE**
1. Open the Submit feedback form (`http://localhost:3000`).
2. Select a Category and enter a valid Subject.
3. Enter `"abcd"` (4 characters) in Details and click **Submit feedback**.

**ACTUAL**  
HTTP `302` → `200`; submission is accepted and assigned reference code `48E7-9D11-B879-BD60`.

**EXPECTED**  
HTTP `400` or `422` validation error; submission rejected and no row inserted.

| Field | Detail |
|---|---|
| **Severity** | Minor (validation misbehaves; valid-length submissions still work) |
| **Priority** | P2 (fix this sprint) |
| **Traces to** | FR-01, TC-03 |
| **Evidence** | `docs/evidence/TC-03-min-minus-1.png` |
| **Assigned** | E. Laurza |
| **Status** | Open |
| **Retest** | December 20, 2026, Pending fix, QA Tester |