# RMS and HRMS layout audit

27 September 2026. Changes are confined to the new frontend; existing API and original frontend remain the baseline.

## Corrections

- Shared field padding respects icon-clearance utilities.
- All three pie views separate wrapping legends from chart rendering.
- Analytics pipeline stage labels and values use normal document flow instead of percentage-sized canvas margins.
- Analytics headings, dashboard controls, and table pagination allow wrapping.
- Hiring trends observes its container resizing, including sidebar changes.
- Cards and grid children can shrink within the sidebar layout; page headings wrap their actions.
- HRMS employee-role legend and donut wrap inside the card.
- Ask Me dashboard actions wrap instead of forcing content outside the viewport.
- Onboarding unavailable metric text wraps within narrow cards.
- Analytics chat panel is constrained to the viewport.

## Repeatable verification

`scripts/preview-all-pages.cjs` inventories RMS/HRMS routes and renders synchronous page components with their initial state. `scripts/check-page-layouts.cjs` checks those fixtures at1440,1024,768 and390px for document overflow and clipped headings/buttons/labels. Results and screenshots are under `test-output/page-audit`. Source route inventory covers119 paths, including aliases:93 rendered initial states,24 redirects/server-dependent wrappers, and2 fixtures requiring special authenticated context. These are not93 populated authenticated workflows.

`scripts/preview-overlaps.cjs` bundles actual interactive pie and pipeline components with synthetic data. `scripts/check-overlaps.cjs` checks full pipeline names, icon clearance, chart/legend separation, toggles and empty/error states at1440,768,390 and320px.

The page fixtures do not run effects, load private data, open every dialog, or exercise every tab. Server-backed employee profile/dashboard/task pages, role permissions, parties, public token forms and loaded-data states still need authenticated visual acceptance. Initial-state geometry and route coverage alone cannot certify every screen. Synthetic previews never submit forms or call paid AI services.

Final geometry results:372 checks passed across93 initial states and four widths after correcting the HRMS dashboard, Ask Me and onboarding failures. Populated pipeline/search/pie checks passed at four widths. The browser runner waits for document completion and saves incremental results; the final onboarding-only rerun replaces its prior failed measurements. Production build and runtime verification are recorded in the workspace brain.md.
