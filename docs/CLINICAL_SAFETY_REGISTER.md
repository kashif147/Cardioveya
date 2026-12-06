# Clinical safety register (seed)

**Status:** Gate 1–2 seed, 6 Dec 2026. Prototype-level hazard log informed by PRD §9 and DCB0129-style practice. Not a formal safety case; no claim of compliance. Needs a named clinical safety officer before any clinical use.

Likelihood/severity are qualitative placeholders for review.

| ID | Hazard | Cause | Prototype control | Verified by | Residual / validation |
|---|---|---|---|---|---|
| H01 | Wrong patient | Context switch, similar names | Sticky banner with 3 identifiers; unsaved-switch confirmation; potential-match review never merges silently | J8 | CV |
| H02 | Outdated lab used for decision | Stale result shown as current | Every value shows date/source; age badge; titration conflict panel for missing/stale | J1, J8 | Staleness windows need CV |
| H03 | Missing data treated as normal | Blank rendered as normal | Distinct NonValue states; "unknown" badge; required fields accept non-value with reason | J1, J8 | — |
| H04 | Unit mismatch | Mixed units across labs/countries | UCUM units stored and displayed; unit shown on every value and axis | Gate 7 | CV for country lab units |
| H05 | Duplicate anticoagulant / duplicate order | Reconciliation, duplicate import | Duplication flag (mock); idempotent import; reconciliation required | J2, J8 | CV |
| H06 | Missed result | Unacknowledged, amended result | Results inbox; amended reopens task; overdue visible | J8 | Escalation owner (G29) |
| H07 | Failed integration unnoticed | Silent failure | Integration monitor; freshness on records; failed/quarantine queues | Integration tests | — |
| H08 | Missed follow-up across organisations | Letter not received | Delivery status + acknowledgement; overdue task | J3 | — |
| H09 | Wrong template version | Template edited under active use | Immutable published versions; instances pinned; migration audited | Template test | — |
| H10 | Unauthorised signing | Role misuse | Permission enforced in store, not only UI; audit | J8 | — |
| H11 | AI hallucination or omission accepted | Over-trust | Evidence spans required; uncertainty shown; nothing written until human accepts; reject reason | AI test | CV per capability |
| H12 | Prototype mistaken for clinical system | Demo shown to clinicians | Persistent synthetic banner; DEMO identifiers; no real endpoints | All | — |
| H13 | Reliance on remote monitoring as emergency channel | Patient expectation | Service hours + emergency instructions on portal and monitoring screens | J4, J7 | CV |
| H14 | Synthetic doses read as guidance | Realistic fixture doses | "Synthetic, not a dosing reference" label; no target doses; clinician review of fixtures | Fixture review | CV (G14) |
| H15 | Risk score from wrong tool/version | Regional tool differences | Tool + version mandatory; country list; no calculator | J2, J7 | CV (G22) |
| H16 | Chart misread | Inconsistent axes, colour-only cues | Units, dates, gaps shown; table alternative; non-colour status | Gate 7 | — |
| H17 | Oncology plan altered by cardiology | Cross-specialty edit | Oncology data read-only; joint decision acknowledgement | J6 | — |
