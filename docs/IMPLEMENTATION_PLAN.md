# Implementation plan

**Status:** proposed at Gate 2, 6 Dec 2026. Starts only after Gate 3 design approval and a decision on where the code lives (G23).

## Proposed stack (to confirm at Gate 4)

| Concern | Proposal | Why |
|---|---|---|
| App | React 19 + TypeScript (strict) + Vite | Required by brief |
| Routing | React Router (data routers) | Nested patient routes, preserved filters |
| Components | Radix UI primitives + own design tokens (CSS variables) | Accessible primitives, original look, no vendor brand |
| Tables | TanStack Table (+ virtualisation) | Sorting, filtering, dense accessible tables |
| Charts | Recharts or visx | Units, gaps, accessible table alternative |
| Icons | Lucide | Clean, consistent, open licence |
| Forms | Own metadata engine + React Hook Form + Zod | Schema-driven, conditional requiredness |
| State | Zustand (typed slices) + IndexedDB persistence | Shared store, guards, reset |
| Dates | date-fns + date-fns-tz | Site time zones, UTC storage |
| Tests | Vitest + Testing Library; Playwright for journeys; axe-core for accessibility | Gate 7 |

Versions are checked against current releases at Gate 4.

## Gates

| Gate | Content | Exit |
|---|---|---|
| 4 Foundation | Design tokens and components; shell, launcher, nav, search, banner, role/country/site switch; store, seed, persistence, audit, permissions; forms engine core; AI panel frame; synthetic banner | Shell navigable; seed loads; role denial enforced; component gallery |
| 5a Core clinical | Referrals, patient summary, timeline, problems, assessments (F01–F03, F06, F07, F30), plans, worklists, schedule | J1 steps 1–7, J2 steps 1–3 |
| 5b Medicines & diagnostics | Medications, reconciliation, titration, anticoagulation (F13–F15); investigations D01/D02/D10, results inbox, report editor | J1, J2, J9 complete |
| 5c Specialty | Shared care (F25), cardio-oncology (F26), MDT (F27, F09), procedures (F16, F17, F21), devices (F19, F20, D14), rehab (F22, F23), monitoring (F24), prevention (F04), F05 | J3–J7 |
| 6 Advanced | AI simulations (13), studios (9), integration monitor, registry staging, analytics, portal, country packs | AI, versioning, registry, country tests |
| 7 QA | Journey tests J1–J9, BRF 8 tests, axe + keyboard, tablet layouts, permission matrix tests, no-endpoint check; README + traceability statuses updated | Test report with failures listed |

Each gate ends with a short demo note to Kashif and updated REQUIREMENTS_TRACEABILITY statuses.
