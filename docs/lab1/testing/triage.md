# Triage Exercise (16-Hour Fix Window)

**Total Estimated Effort:** 27.75 hours  
**Window Capacity:** 16.00 hours (15.75 hours scheduled, 12.00 hours deferred)  

## Ordered Triage Table

| Order | ID | Defect | Severity | Priority | Est. (h) | Running Total (h) | Decision |
|---|---|---|---|---|---|---|---|
| 1 | H-01 | Student can open another student's request by changing the id in the URL | Critical | P1 | 2.00 | 2.00 | Fix |
| 2 | H-04 | Failed login attempts write the typed password to the server log | Critical | P1 | 1.00 | 3.00 | Fix |
| 3 | H-11 | DB unreachable error shows full stack trace, file paths, and DB user | Critical | P1 | 1.00 | 4.00 | Fix |
| 4 | H-05 | Request form has no CSRF token; external form submits successfully | Major | P1 | 2.00 | 6.00 | Fix |
| 5 | H-12 | Logout is a GET link (CSRF logout via image tag) | Major | P2 | 1.00 | 7.00 | Fix |
| 6 | H-07 | Pressing F5 after submitting files a duplicate request | Major | P2 | 1.50 | 8.50 | Fix |
| 7 | H-03 | Monthly report crashes (500) when a month has no requests | Major | P2 | 3.00 | 11.50 | Fix |
| 8 | H-10 | Stylesheet removes focus outlines on every page | Minor | P2 | 0.50 | 12.00 | Fix |
| 9 | H-06 | Request status shown by colour alone (no text label) | Minor | P2 | 1.50 | 13.50 | Fix |
| 10 | H-14 | Staff queue shows submission times 8 hours behind (UTC vs PHT) | Minor | P2 | 2.00 | 15.50 | Fix |
| 11 | H-02 | Login page heading reads "Registar Office" | Trivial | P2 | 0.25 | 15.75 | Fix |
| --- | --- | **16-Hour Window Cutoff** | --- | --- | --- | **15.75** | --- |
| 12 | H-13 | Long purpose pushes request table off the screen on phones | Minor | P3 | 1.00 | 16.75 | Defer |
| 13 | H-08 | CSV export garbles names with `ñ` when opened in Excel | Minor | P3 | 2.00 | 18.75 | Defer |
| 14 | H-09 | Staff queue takes 9s to load with 500 requests (NFR-01 requires 2s) | Major | P3 | 4.00 | 22.75 | Defer |
| 15 | H-15 | Bulk import fails for files over 1,000 rows (planned next semester) | Minor | P4 | 5.00 | 27.75 | Defer |

---

## Deferral Justifications (Known Issues)

* **H-13 (Defer — 1.00 h):** The request table remains usable on desktop and can still be scrolled horizontally on phones, so it is deferred behind security and functional fixes and documented in Known Issues.
* **H-08 (Defer — 2.00 h):** UTF-8 character encoding in Excel exports only affects admin downloads and has a manual workaround (importing as UTF-8 in Excel), so it is moved to the next sprint and listed in Known Issues.
* **H-09 (Defer — 4.00 h):** Optimizing the staff queue query for 500+ records takes 4 hours and is unlikely to impact a small showcase dataset, so it is deferred and documented in Known Issues.
* **H-15 (Defer — 5.00 h):** Bulk import is planned for next semester and will not be demonstrated at the Round 2 showcase, so fixing the 1,000-row limit is deferred to Known Issues.