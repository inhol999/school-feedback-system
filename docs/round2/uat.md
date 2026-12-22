# Round 2 — User Acceptance Testing (UAT)

**System:** School Feedback and Suggestion System  
**Project:** Team ReneeGan — BSIT 3E  
**Deployment:** https://studentfeedback-beige-phi.vercel.app  

## Participant P1 — Registered student, first use

**Date:** December 22, 2026  
**Device:** Laptop, Google Chrome  
**Task:** “You noticed that a classroom projector is not working. Submit a concern about it, then find your submission and check its current status.”  
**Result:** Completed  
**Time:** 4 min 35 sec

### Observations

- **0:12** — Hesitated for around 12 seconds when choosing the feedback category because the participant was unsure whether the issue belonged under a facility-related category.
- **2:50** — Opened the home page again before noticing the link to track a submission. No data was lost.
- **3:50** — Paused for around 8 seconds on the confirmation page while trying to identify the tracking/reference number.  
  → **ENH-021 — Minor/P2:** Make the tracking/reference number more noticeable and explain that it can be used to check the submission status.

**Question asked aloud:** “Do I use this number to check if they already fixed it?”

### Afterwards

**Confusing:** “I wasn't sure which number I should keep to track my concern.”  
**Expected:** The participant expected the confirmation page to clearly explain that the reference number can be used to check the submission's status.

**Outcome:** P1 successfully submitted the concern and located the tracking page, where the submission appeared with its initial **Pending** status.

---

## Participant P2 — Department staff, first use

**Date:** December 22, 2026  
**Device:** Laptop, Google Chrome  
**Task:** “A feedback item about a classroom projector has been assigned to your department. Find the item, review its details, update its progress, and submit an action report describing what your department did.”  
**Result:** Completed  
**Time:** 6 min 20 sec

### Observations

- **0:40** — Paused for around 10 seconds while checking which queue contained the assigned item.
- **1:15** — Opened the staff dashboard's recent activity section first, then moved to the department inbox.
- **4:50** — Paused for around 9 seconds before submitting the action report to confirm that the remarks described the action taken.  
  → **ENH-022 — Minor/P2:** Make the next step clearer after department staff submit an action report.

**Question asked aloud:** “After I send the report, does the administrator review it next?”

### Afterwards

**Confusing:** The participant was unsure what would happen after submitting the department action report.  
**Expected:** The participant expected a clear message that the report had been sent for administrator review and that the item would wait for the administrator's decision.

**Outcome:** P2 found the assigned feedback in the department inbox, opened its details, moved the item through the available progress status, and submitted an action report. The item then appeared as **Awaiting Admin Review**, consistent with the documented workflow.

---

## UAT Summary

| Measure | Result |
|---|---:|
| Participants | 2 |
| Intended user roles covered | Student and department staff |
| Tasks attempted | 2 |
| Tasks completed | 2 |
| Completion rate | 100% |
| Session times | 4 min 35 sec and 6 min 20 sec |
| Median time | 5 min 27.5 sec (approximately 5 min 28 sec) |
| Confirmed defects produced | 0 |
| Enhancements suggested | ENH-021 and ENH-022 |

## Findings and Follow-up

| ID | Finding | Type | Severity | Priority | Recommended follow-up |
|---|---|---|---|---|---|
| ENH-021 | The tracking/reference number was not immediately noticeable, and its purpose was not clear. | Enhancement | Minor | P2 | Improve the confirmation page wording and visual emphasis around the tracking number. |
| ENH-022 | The next step after department staff submit an action report was unclear. | Enhancement | Minor | P2 | Show a clear confirmation that the report was sent to the administrator for review. |

These are usability enhancements from the UAT observations, not confirmed software defects. They are not classified as Critical or P1 issues.

## Conclusion

Both intended user roles completed their assigned tasks without direct help. The student was able to submit and track a concern, while department staff was able to find assigned feedback, update its progress, and submit an action report. The completion rate was 100%, with a median time of approximately 5 minutes and 28 seconds.

The main improvement areas are making the tracking/reference number easier to recognize and explaining what happens after a department action report is submitted.
