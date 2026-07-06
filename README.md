# UCM Automation System

Static web prototype generated from the PRD for the Used Car Management (UCM) Automation System.

## Run

Open `index.html` in a browser. No installation or build step is required.

Demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| Dealer | dealer@proton-emas.my | dealer123 |
| Network Operations | ops@proton-emas.my | ops123 |
| UCM Reviewer | ucm@proton-emas.my | ucm123 |
| Finance | finance@proton-emas.my | finance123 |

## Implemented PRD Coverage

| PRD ID | Requirement | Coverage |
| --- | --- | --- |
| FR-001 | Dealer Authentication | Demo credential login with role-based navigation. |
| FR-002 | Claim Submission | Dealer claim form covering all PRD input fields. |
| FR-003 | Document Upload | Mandatory and conditional document upload metadata for PDF, JPEG, and PNG. |
| FR-004 | Mandatory Validation | Submission is blocked until required fields and documents are complete. |
| FR-005 | AI Document Verification | Simulated AI pre-check for completeness, format, OCR quality risk, signature risk, duplicate submissions, and family evidence. |
| FR-006 | Workflow Management | Dealer submission routes to UCM review, then Finance payout, rejection, and paid states. |
| FR-007 | Status Tracking | Dealer and internal claim dashboards with live status tables. |
| FR-008 | Email Notification | In-app email-style notifications for submission, approval, rejection, processing, and payout. |
| FR-009 | Audit Logging | Audit log records sign-in, submission, AI verification, approvals, rejections, and payout events. |
| FR-010 | Reporting Dashboard | Metrics for claims, payout, compliance pass rate, status mix, and turnaround target. |

## Notes

The prototype stores data in browser `localStorage`. Uploaded file contents are not persisted; only metadata is retained. A production version should replace this with secure server-side storage, encrypted sensitive fields, real authentication, email delivery, OCR/AI services, and PDPA-aligned retention controls.
