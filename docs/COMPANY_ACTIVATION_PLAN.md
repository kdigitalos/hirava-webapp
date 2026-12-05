# Company activation implementation boundary

Verified 2026-09-27: Kdigital's registration for ahfi739@gmail.com is APPROVED, RMS-only, 20 users, HALF_YEARLY. Auth0 invitation configuration is present (not a provider delivery test). No invitation or account activation was performed.

## Architecture decision

Owner selected ONE SHARED HIRAVA WEBSITE. Existing backend is single-customer-per-deployment. Its imported business tables use the public schema without a universal customer key. Native authentication checks the configured customer; module configuration is deployment-wide. Calling the existing invitation service now would add an admin to the existing company, not provision a new company.

Read-only infrastructure check confirms PostgreSQL and the configured database role can create databases and schemas. No database/schema was created. Prefer isolated company databases behind the shared entrypoint to preserve the existing imported-table boundary; routing must authenticate membership before choosing a company runtime. Root platform accounts stay in the control workspace. Ordinary customer tokens must never fall back into that workspace when membership or routing fails.

For a shared website, introduce an authenticated membership directory and server-resolved isolated company database/session before enabling invitations. Resolve company context from verified identity/membership, never an unchecked request company ID. Include background jobs, public application/interview links, file storage, exports and callbacks in the isolation boundary. Preserve the existing customer data and original frontend behavior.

For separate websites, provision a separate configured API/database and frontend entry for each company. A platform registry can track provisioning and subscriptions; infrastructure targets and callback domains are required before live deployment.

## Required activation sequence

1. Lock an approved registration and persist an idempotent activation operation with requested terms and selected company-admin identity.
2. Provision isolated empty company storage and organization metadata. Verify it cannot read the existing company's records.
3. Save owner-confirmed subscription dates, RMS/HRMS entitlements and seat limits; keep workspace unavailable until provisioning succeeds.
4. Create the company-admin membership in the target workspace and use the existing Auth0 provider recovery pattern to invite that identity. Record provider acceptance separately from delivery.
5. Route login to the authorized company and enforce entitlement, suspension, expiry and seat limits on the server. Expose team account management for RMS-only customers too (the retained account-management UI currently lives under HRMS).
6. Provide retryable setup/invitation states and owner subscription management without duplicate companies or accounts.

## Acceptance

Use two synthetic companies to verify that list/detail/write/export/file/public-link/background paths cannot cross companies. Test RMS-only denial of HRMS, subscription expiry/suspension, concurrent final-seat invites, invitation recovery, rejected/unapproved registration denial and repeated activation. No live invitation until the target workspace and routing are verified.
