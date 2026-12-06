# Cardioveya · cardiovascular care platform prototype

**SYNTHETIC PROTOTYPE · NOT FOR CLINICAL USE.** Independent product prototype (no MAHA code, data or branding). Fictional patients only; signatures, integrations and AI are simulated; no network calls to clinical systems or AI services. Medication doses in demo data are synthetic display values, not a dosing reference.

Design and analysis documents live next to this folder in `../docs/` (traceability, workflows, information architecture, data model, design system, safety register, implementation plan).

## Status

| Gate | Status |
|---|---|
| 1 Requirements analysis | Done (docs) |
| 2 Information architecture | Done (docs) |
| 3 UI/UX direction | Done: **B · Pathway Lanes** approved 6 Dec 2026 |
| 4 Shared foundation | **Implemented and tested** (0.4.0) |
| 5 Clinical workflows | **Implemented and tested** (5a/5b in 0.5.0; 5c in this version, 0.6.0) |
| 6 Advanced capabilities | Not started |
| 7 Quality assurance | Not started (Gate 4 unit/UI tests only) |

### Implemented in Gate 4
- Design tokens and components: status chips (text plus colour), value cells with explicit Unknown and stale states, sortable accessible tables, drawer and modal with focus trap and Esc, toasts.
- App shell: persistent synthetic banner, top bar, Ctrl K or `/` command search (patients by name, DEMO id or country identifier, plus screens), app launcher, collapsible nav rail filtered by role, country pack, site and demo-role switchers, reset demo data.
- Typed store (Zustand), persisted to localStorage, with seed version and reset. Permission guard enforced inside store actions, and every action audited, including denied attempts. Task state machine (acknowledge, complete, defer or escalate with reason). Simulated failed save.
- Synthetic data: 7 patients (DEMO-001 to DEMO-007), 18 demo users, 6 sites across NZ/AU/IE/UK, conditions, concurrent plans, observations (including a pending eGFR shown as Unknown), medicines, tasks, timeline, referrals and monitoring feeds. Dates are generated relative to today.
- Patient workspace: sticky banner (identifiers per country pack, three-state allergy status, interpreter, plan chips, source freshness); pathway lanes with 6 m, 18 m and all ranges, a table alternative, a shared-task lane, a monitoring lane and an event drawer; summary panels; timeline with filters kept in the URL; patient audit; unsaved-changes guard on leaving the patient.
- Forms engine: metadata schema, conditional visibility and requiredness, non-values that need a reason (missing, not assessed, declined and others), data-entry ranges (not clinical thresholds), units, DEMO-coded concepts, hidden answers pruned before signing, version pinning, draft and simulated sign. Signing writes observations and a timeline entry. Demonstrated with **F03 Examination v1.0**.
- AI panel (fixture-driven): pre-consultation summary for DEMO-001 with numbered sources, an uncertainty block, Accept, Edit and Reject (reject needs a reason), audited. Nothing is written to the record until accepted.
- Worklists (S11), role dashboard (S01: each count opens a filtered list), patients (S03, with a duplicate warning that never merges automatically), audit log (S19), country pack comparison (S26), about page.
- Modules due in Gates 5 and 6 are visible in the navigation with a G5 or G6 tag. They open a page that says which gate builds them. No fake screens.

### Implemented in Gate 5a/5b
- Referral inbox (S02): state filter, waiting time, drawer with the referral letter, AI-extracted fields highlighted against the source text with confidence, per-field accept or reject, recorded review. Triage flow received → triage → accepted → booked, with redirect, decline, cancel and info requested (reason required). Administrators can triage and book but not accept; acceptance needs an urgency and creates a booking task.
- Problem list (S44): coded add (demo value set, DEMO codes flagged), duplicate active problem refused, resolve with reason, history kept.
- Care plans (S06): activate published template versions only (draft v1.1 refused), version pinned, at least one linked condition, duplicate active template refused, free lane chosen; default tasks deduplicated across concurrent plans by linking. Goals written by the clinician; achieved or changed needs a reason and keeps history. Pause, complete, close with reason.
- Medications (S07, F13): active list with pending changes, side-by-side reconciliation (this service, GP import, patient reported) with discrepancy type, resolve with resolution and reason; reconciliation never changes a prescription. History of superseded orders and change requests.
- Titration workspace (S08, F14): current regimen, trends (HR, SBP, weight, potassium, latest eGFR) with table alternative, proposals. Data-quality checks only (pending or unknown eGFR, preliminary or old labs, stale home feed, open reconciliation, mock interaction flags); each must be acknowledged before signing. No dose is suggested. Propose (dose, rationale and monitoring task are clinician-entered), sign (role and nurse-practitioner scope enforced), return with reason. Signing supersedes the previous order, creates the new order, a monitoring task and a GP letter draft, closes the sign task, and writes timeline and audit.
- Investigations (S09): request from the D01–D14 catalogue (non-P0 templates labelled draft), reason required. Demo source-message controls: preliminary, final, amended and duplicate. Duplicate messages are ignored and audited. Amended results keep the previous version, show the change and reopen review. Preliminary results cannot be acknowledged. ECG machine statements are labelled unconfirmed. Laboratory trends.
- Results inbox (S49): latest version per request, unacknowledged by default.
- Correspondence (patient tab and global): letter draft → signed → sent → delivered → acknowledged; only the GP role can acknowledge; delivery is simulated.

### Implemented in Gate 5c
- Forms library (S05): F04, F05, F09, F16, F17, F19–F27 added to the forms engine (F18 as a draft template that cannot be signed). Form picker with tier and lifecycle, F05 "not emergency triage" banner, amendments that keep the original, need a reason, and show a field-by-field comparison.
- Care services tab per patient and service pages: Heart failure, Rhythm and AF, Cath lab and procedures, Devices, Structural and valve, MDT meetings, Rehabilitation, Remote monitoring, Prevention, Cardio-oncology, Schedule (S43, read-only aggregation).
- Procedures (S12, F16, F21, F25): stage track, readiness checklist (N/A needs a reason; open items block scheduling; locked once scheduled), discharge blocked until a shared-care summary is drafted from the record (refused while reconciliation is open) and signed; GP acknowledgement.
- Devices (S13, F19, F20, D14): device register, transmissions with vendor priority as received (not re-scored), alerts first; routine transmissions clear in one step, alerts need a review note; dispositions create tasks; duplicate transmissions ignored and audited; disconnected state after a placeholder window.
- Rehab (S14, F22, F23): referral → intake → active (clinician-set planned sessions) → completed; missed session needs a reason and creates a follow-up task; completion needs attendance.
- Heart Team (S29, F09, F27): evidence pack with method comparison, list for meeting, record discussion (two or more participants including a consultant or interventional cardiologist, options, patient preference, decision, dissent, owner, review date), sign (role-limited) creates an action task and GP letter draft.
- Cardio-oncology (S15, F26): oncology regimen read-only from a mock external record, descriptive LVEF comparison with method check, clinician-set surveillance items that can be requested as orders or cancelled with reason, joint decision letter to oncology with recorded external acknowledgement. The oncology plan is never changed.
- Prevention (S46, F04): clinician-entered risk result with model name and version; no calculation.
- Remote monitoring (S24, F24): service-hours notice, stale feeds, review with action (escalation needs a note and creates an urgent task), trends without interpolation.

### Known limitations (Gate 4)
- Only F03 is wired into the forms engine. F01–F30 and D01–D14 arrive in Gate 5.
- Amendments, history comparison and the studios are not built yet.
- Lane markers stack vertically when many events fall close together. Clustering is planned for Gate 5.
- Linter warnings for `Date.now()` during render are accepted for time-relative display.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # vitest: 45 tests
npm run build      # typecheck + production build
```

Node 20 or later. No environment variables, back end or network services.

## Route map (Gates 4 and 5)

| Route | Screen |
|---|---|
| `/dashboard` | S01 role dashboard |
| `/launcher` | S27 app launcher |
| `/worklists` | S11 worklists (`?scope=mine|all&status=`) |
| `/patients` | S03 patient search |
| `/patients/:id/overview` | S04 patient summary with pathway lanes and AI panel |
| `/patients/:id/timeline` | S10 timeline (`?cat=&plan=`) |
| `/patients/:id/assessment` | S05 forms engine (F03) |
| `/patients/:id/audit` | Patient audit |
| `/referrals` | S02 referral inbox |
| `/results` | S49 results inbox |
| `/correspondence` | Correspondence |
| `/patients/:id/problems` | S44 problem list |
| `/patients/:id/plans` | S06 care plans |
| `/patients/:id/medications` | S07 medications and reconciliation |
| `/patients/:id/titration` | S08 titration workspace |
| `/patients/:id/investigations` | S09 investigations |
| `/patients/:id/discharge` | Patient correspondence |
| `/patients/:id/services` | Care services (procedures, rehab, device, Heart Team, cardio-oncology) |
| `/patients/:id/monitoring` | Remote monitoring (S24) |
| `/patients/:id/assessment?form=F04` | Forms library (any F-code) |
| `/services/hf`, `/services/af`, `/procedures`, `/services/devices`, `/services/structural`, `/mdt`, `/services/rehab`, `/monitoring`, `/services/prevention`, `/services/cardio-oncology`, `/schedule` | Service pages |
| `/audit` | S19 audit log |
| `/settings/country` | S26 country packs |
| `/about` | Prototype statement |
| anything else | Labelled "scheduled for Gate N" page |

## Demo roles
Switch roles in the top bar. These are demo labels, not real authentication. The permission matrix is in `src/domain/permissions.ts` and `../docs/INFORMATION_ARCHITECTURE.md` §6. Example: Booking administrator cannot sign assessments. The button is disabled with a stated reason, and the store rejects and audits the attempt.

## Test results (6 Dec 2026)
`npm test`: 5 files, **45 passed, 0 failed**. They cover:
- Forms engine: required fields, conditional fields, non-values that need a reason, ranges, pruning hidden answers.
- Store: permission denial enforced and audited, signing writes observations and timeline, signed records cannot be edited in place, failed save, task transitions and reasons, AI reject needs a reason, pending eGFR stays Unknown, country switch leaves clinical data unchanged, reset.
- UI: synthetic and patient banners, concurrent lanes, Unknown result, country switch changes the identifier label, sign disabled with a reason, unsaved-changes block, validation messages, deferring a task needs a reason, planned modules are labelled.
- Journeys J1 and J2 (store level): referral role limits and transitions; template version rules; preliminary, final, duplicate and amended results with version chain and reopened review; titration checks acknowledged before signing, supersede, monitoring task and GP letter; nurse-practitioner scope refusal audited; GP-only acknowledgement; concurrent AF and HF plans sharing one renal task; reconciliation needs a reason and never changes a prescription; ECG acknowledgement role-limited.
- No network APIs used in source.

- Journeys J3–J7 (store level): readiness blocking and N/A reasons, procedure role limits, discharge needs a signed summary, GP acknowledgement, rehab flow with missed-session follow-up, draft forms cannot be signed, device alert review rules and duplicate handling, Heart Team required elements and sign permission, surveillance and joint decision, F04 conditional requirements, amendments, monitoring review.

Not yet covered by automated tests: Gate 5 screens are checked by screenshot review only (UI tests for them are planned in Gate 7).

`npm run build`: typecheck clean, build succeeds.

## Structure
```
src/
  domain/     types, permissions, country packs, formatting
  data/       synthetic seed, AI fixtures
  store/      typed store with guards and audit
  forms/      metadata engine, definitions, renderer
  components/ shell, lanes, AI panel, UI primitives
  routes/     screens
  styles/     tokens, base, shell
  test/       vitest suites
```
