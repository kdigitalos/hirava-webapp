# Old-to-new feature audit — 26 September 2026

This frontend must preserve the original RMS/HRMS functionality while changing presentation. The original frontend and API are unchanged.

## Corrections from this audit

- AI voice interview existed but was nested under Rounds & feedback > L1 > a collapsed disclosure. It now has a dedicated **AI voice interview** tab on interview details, with its controls expanded. Create/copy/withdraw link, question review, duration, follow-ups, saved transcripts and summaries retain the same backend calls and readiness restrictions.
- Restored the dashboard's independent job-statistics type/date filters, yearly candidate-outcome chart and percentage-change values supplied by the backend. Quick actions and all other dashboard widgets remain.

## Where the existing features are available

| Feature | New frontend entry point |
| --- | --- |
| Job creation and AI description drafting | RMS > Job openings > New job |
| Existing-candidate matching and job distribution | Job details > matching/distribution sections |
| Resume screening, extraction, OCR and employment review | Candidate details > AI assessment |
| Candidate profile, resume and consent records | Candidate details > Overview / Documents / Consent & records |
| Interview scheduling, next rounds and assigned reviewers | Interviews > interview details > Rounds & feedback |
| Live AI interview agent, candidate links and transcripts | Interview details > AI voice interview |
| AI questions, history and feedback summaries | Interview details > AI preparation |
| Interview email and AI drafting | Interview create/schedule form; saved email in interview details > Email |
| Feedback tasks and reminders | RMS > Feedback tasks; interview round cards |
| Work queue, reports/activity, duplicates, talent pools, other matching roles | RMS > Operations |
| Recruitment dashboards and analytics | RMS > Dashboard / Analytics |
| Employees and profile/documents/probation/requests | HRMS > Employee Management > module navigation |
| Attendance and leave workflows | HRMS > Attendance & leave > module navigation |
| Onboarding, exits and settlement | HRMS > On Boarding / Exit Management |
| Employee self-service workflows | HRMS > Employee Self service; employee portal navigation |
| Assets, categories, allocations, returns, damage/loss | HRMS > Asset Management |
| Helpdesk, knowledge base and reports | HRMS > Ask Me |
| Company, branches, departments, designations and access | HRMS > Organization Setup; admin-only Account Access |
| Payroll foundation | HRMS > Payroll |
| Internal recruitment and employee job openings | HRMS > Recruitment; employee Job Openings |
| Search, theme, profile and system switch | Shared header |

## Evidence and limits

`node scripts/audit-feature-parity.cjs` compares the current original and new sources, excluding generated code. At this audit: 529 original TS/TSX/CSS files and 127 page files retained; no missing literal API paths or feature imports. Custom JSX comparisons were also reviewed: navigation/layout replacements delegate to the shared shell, ESS delegates to its view, and dashboard business-widget omissions were restored.

These checks establish source and entry-point coverage, not complete signed-in behavioral parity. Data permissions, provider readiness and account/employee linkage still apply. Live voice calls, email delivery, hiring changes and payroll mutations were not invoked during the audit. Inherited general-chat, messages and notification previews are not working integrations; their explicit not-connected states remain. The new design does not make unfinished features from the original application complete.
