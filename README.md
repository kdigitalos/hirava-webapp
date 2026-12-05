# Hirava new webapp

Independent alternate frontend for the existing Hirava API. Source was copied from the working frontend to preserve the full RMS and HRMS route inventory, API contracts, workflow actions and authentication. The existing `hirava-api` and `hirava-webapp` folders are not modified by this project. There is no Git remote or deployment workflow configured for this new folder.

## Run

```powershell
npm ci
npm run dev
```

New frontend: http://localhost:3001. Existing frontend remains on port 3000. Existing API is configured by `HIRAVA_API_URL` in this app's ignored `.env.local`; default http://127.0.0.1:8000. No duplicate database or backend is created. Actions in either frontend affect the same backend records.

Production: `npm run build`, then `npm start` (port 3001).

## Authentication on a second port

The private local configuration was copied without printing credentials, with `APP_BASE_URL=http://localhost:3001` and a fresh session encryption secret. Auth0 session/transaction cookies and local-session/ESS cookies are independently named so the two frontends can coexist.

The existing Auth0 application must allow these URLs before logging into the new app:

- Allowed Callback URLs: `http://localhost:3001/api/auth/callback`
- Allowed Logout URLs: `http://localhost:3001`
- Allowed Web Origins: `http://localhost:3001`

Keep the existing port 3000 entries. No Auth0 configuration or backend security was changed. Do not commit `.env.local` or copy credentials into screenshots/docs.

## Design and coverage

Reference: workspace-root `Hirava RMS.html`. Shared shell adds the light sidebar, RMS/HRMS switch, collapsible navigation, mobile drawer, page finder and signed-in identity. HRMS module subnavigation becomes a horizontal section navigation. Shared canvas styling covers tables, cards, form fields and buttons. The RMS dashboard has redesigned metrics/chart/quick actions using the existing API; synthetic prototype counts and “agents running” claims were not copied. Existing deeper workflow forms and controls are retained and themed, rather than replaced with mock actions.

Complete route coverage is retained: jobs, candidates, interview rounds, AI tools, voice interview, operations, analytics, HRMS organization, employees, attendance/leave, onboarding, exits, assets, employee self-service, claims/helpdesk, payroll foundation and public careers/feedback. Existing backend limitations still apply: this frontend does not add missing statutory payroll, job-board posting, email/calendar delivery or any backend-only capability.

## Manual acceptance

1. Sign in on port 3001 after allowing its callback URL. Switch RMS/HRMS and check the correct role-specific navigation.
2. Dashboard metrics should match the original app for the same filters; an unavailable API should not be represented as success.
3. Open existing jobs, candidates, interviews and Operations. Verify detail links, forms and browser Back.
4. Open HRMS Employees, Attendance & Leave, Payroll, Onboarding, Assets, Organization and employee services. Use horizontal module tabs and verify existing data loads.
5. On a narrow screen, open/close navigation and use keyboard focus/search. Check forms and tables for clipping.
6. Compare original port 3000 session: it should remain signed in independently. Avoid submitting duplicate mutations when testing both frontends.

No real emails, hiring actions or payroll payments are sent as part of UI verification.

## Verified on 2026-09-26

- Production build, TypeScript and focused lint passed. Existing Auth0 SDK dependency warnings remain.
- 127/127 page routes preserved; all 26 shared navigation destinations exist.
- Shared-shell fixtures passed desktop (1440px) and mobile (390px) width checks for RMS and HRMS. These are isolated layout fixtures, not live application data or a full-screen acceptance test.
- Runtime smoke checks passed on port 3001: login page, protected-module redirects, public voice page, correct callback URL and distinct Auth0 transaction cookie.
- Source fingerprint checks found no changes in either original project.
- Authenticated end-to-end workflow testing remains manual. The existing API must be running; this task did not start or stop either original app.

Verification helpers: `node scripts/preview-workspace.cjs` renders shell fixtures; `node scripts/check-workspace-layout.cjs` expects an isolated Chrome debugging session on port 9229 and closes that browser; `node scripts/smoke-new-webapp.cjs` checks a running new frontend. Artifacts are ignored under `test-output/`.

## Page-content redesign follow-up

Candidate detail now uses an identity header, contact summary, Overview / AI assessment / Documents / Consent & records tabs and compact hiring-stage timeline. Interview detail separates scheduling information, rounds/feedback, AI preparation and email. Job detail separates description, role details, candidate matches and distribution while retaining lifecycle actions. Employee directory defaults to profile cards and retains a Table toggle, filters, pagination and existing dialogs. Other routes remain present; this is not a claim that all 127 pages have individually rebuilt layouts.

Production build and TypeScript passed after these changes. New record/timeline component lint passed. Actual record components were rendered with synthetic data and checked at desktop and mobile widths. Validate real edit/save, document, assessment and scheduling flows while signed in; no records were changed during UI verification.


### Application-wide design pass (26 September 2026)

See [Feature parity and entry points](docs/FEATURE_PARITY.md) for the old-to-new feature audit. AI voice interview now has a dedicated tab on interview details; original dashboard filters, candidate outcomes and percentage changes have been restored.

Follow-up correction: Exit Management still had its old side-by-side parent layout despite the new navigation. This is now corrected. Visual regression fixtures now include the actual Exit layout/page and ESS layout/view at desktop and mobile widths. ESS uses a compact neutral profile card, separate loading/failure states and the backend's actual 403 response for missing employee linkage. An error does not imply empty payroll or profile records. No account-to-employee link is created by this UI change.

The new frontend now uses the reference Inter font and logo, source-level shared controls across RMS and HRMS, compact tables, fields, cards and portal dialogs. HRMS module layouts use horizontal navigation; original employee/admin ESS destinations, recruitment query tabs and admin-only Account Access remain. Candidate/interview creation uses a two-column form. AI drafting uses a context/preview workbench. Jobs, operations, payroll, accounts, sign-in and system selection share the design language.

The header again exposes search, messages, notifications, theme, assistant and account controls. Messages/notifications in the inherited frontend were static samples; the new frontend shows an explicit not-connected state. The general assistant chat remains a preview; existing workflow AI features are unaffected.

Verification: all 127 original page files remain. Source comparison of 403 components finds no removed business-action handlers; the old employee-sidebar collapse handler was replaced by navigation links. Component layout checks use synthetic data and cover tables, forms, AI, module navigation and a real branch dialog at 1440px and 390px. These are not authenticated end-to-end acceptance tests. Use `docs/design-coverage.json` for the full route inventory and `test-output/interface` for local visual evidence. No backend/original-frontend files were changed and no AI requests or business mutations were used during checks.
