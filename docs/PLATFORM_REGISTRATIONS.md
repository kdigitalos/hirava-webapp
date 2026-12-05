# Company registration review

Open `/platform/registrations`, or use the Platform Admin card on `/systems` when authorized. Search by company name, expand details, and paginate through saved requests. This page is separate from both RMS and HRMS.

Backend configuration `PLATFORM_ADMIN_USER_IDS` is a comma-separated allowlist of existing internal `users.id` values. It defaults empty. Only authenticated, active accounts in the configured customer deployment can pass the allowlist. A normal company admin role does not grant this access. Resolve and verify the intended staff account before configuring its ID; restart the API after changing configuration. Never put this allowlist in browser configuration.

Manual checks: authorized staff can see a previously submitted request and its subscription/contact/address fields; search filters the list; a normal customer admin sees access denied; signed-out API calls return401. Module flags do not grant or revoke this independent permission.

Owner review is available under each request: approve for company setup, reject with a reason, or return to pending. Decisions and the requested plan/user-count snapshot are stored separately from the original form, with reviewer/time, version checks and audit events. Approval does not activate accounts, send invitations, collect payments or provision subscriptions. The inbox reads this API's database; it does not aggregate separate deployment databases.

To test: expand Review this request, select a decision, add a note and Save decision. Refresh and verify the saved decision. A rejection requires a reason. Saving from a stale second tab returns a conflict rather than overwriting the first review. Migration f966de08 adds the review table. The owner account designated by the user is now configured locally.
