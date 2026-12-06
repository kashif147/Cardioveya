# Gaps, contradictions, assumptions and decisions

**Gate 1 deliverable · 6 Dec 2026.** Each item: the issue, its sources, the proposed resolution used in the prototype, and whether clinical (or other specialist) validation is needed before production. All items were accepted by Kashif on 6 Dec 2026. "Proposed" items become "Decided" when Kashif agrees or the item is low risk and reversible (marked *default*).

**CV** = clinical validation required · **GV** = governance/legal/registry validation · **PD** = product decision for Kashif

## 1. Contradictions between sources

| ID | Issue | Sources | Proposed resolution | Validation |
|---|---|---|---|---|
| G01 | **Cardio-oncology priority.** Release table puts cardio-oncology in P1, but CO-01/CO-02 are P0 functional requirements and PRD journey 4 requires it. F26 is not in BRF's "fully implement" list. | PRD §A, §4, §10; BRF 3 | Treat CO-01/02, S15 and F26 as **T1 in the prototype** (journey must work end-to-end); keep product release label "P1" in the UI. | PD; CV for surveillance intervals (none pre-filled) |
| G02 | **F05 Chest pain/ACS priority.** BRF requires F05 fully implemented (F01–F07), but ACS is a P1 release item and PRD forbids emergency triage replacement. | PRD §A, §B F05, §3; BRF 3 | Implement F05 fully as **retrospective event documentation** (times as reported, source ownership). Persistent notice: "Not for emergency triage". No GRACE/TIMI calculation. | CV (emergency boundary) |
| G03 | **Home/remote monitoring.** BRF requires F24 and S24 fully implemented; PRD puts remote monitoring (RPM-01) in P2. | PRD §A, RPM-01; BRF 1, 3 | F24/S24 **T1 for clinician-reviewed patient-reported and mock-device readings**, labelled "P2 product scope". Show service hours, "not monitored continuously" and emergency instructions; stale/missing feed explicit. Alert prioritisation rules are placeholders. | CV (alert ownership, response expectations); GV (regulatory intended purpose) |
| G04 | **Registry staging scope.** RPT-01 and §8 name only NZ ANZACS-QI; BRF 6 asks for country registry staging templates; §F2 lists programmes in all four countries. | PRD §4, §8, §F2; BRF 6 | One canonical registry engine. **NZ ANZACS-QI-style** mapping is the deepest demo; **AU NCR, IE NOCA IHAA, UK NICOR (MINAP/PCI)** as illustrative mappings with a visible "unverified field list, official dictionary not obtained" label. No real submission channel. | GV (official dictionaries, participation agreements) |
| G05 | **Locale defaults vs country switch.** PRD §6 fixes NZ date convention, NZ time and metric units; BRF 6 requires locale differences per country. | PRD §6; BRF 6 | Locale comes from the **country pack**; time zone from the **site** (AU spans several zones; UK/IE share one). Keep unambiguous **DD MMM YYYY** and 24-hour time in all packs (avoids DD/MM vs MM/DD error); metric/SI units in all four; UTC storage. Packs vary identifier labels, terminology editions, medicines dictionary, registry, classifications, spelling of a few labels. | PD *default*; CV for any unit differences (e.g. lab units) |
| G06 | **"Build now; do not stop at planning"** (BRF) vs Kashif's gated approach with approval at Gate 3. | BRF last line; USR §14, §16 | Kashif's instruction wins: stop after Gate 3 for design approval. | Decided |
| G07 | **Scope scale.** USR asks for 26 modules, 9 studios, 13 AI capabilities, 7 journeys; PRD P0 is referral, general cardiology, HF, AF, medication, investigations, tasks, shared care; BRF adds S20–S26 and full forms. Building everything to full depth in one pass is not realistic. | USR §5, §9; PRD §A; BRF 1 | Nothing removed; every item gets an explicit **depth tier T1–T4** (REQUIREMENTS_TRACEABILITY §1) and build order (IMPLEMENTATION_PLAN). Tiers show in the UI. | PD |
| G08 | **Journey mismatch.** USR lists 7 journeys; PRD lists 6 acceptance journeys (includes a safety journey; lacks valve MDT and prevention); BRF says "six end-to-end journeys" and "six original fictional records". No PRD patient fits prevention. | USR §13; PRD §10; BRF 5, 8 | Run the **union: J1–J9** (CLINICAL_WORKFLOWS §3). Add **DEMO-007** (primary prevention). Deviation from "six records" noted. | PD |
| G09 | **Prevention priority and risk tools.** BRF requires F04 fully implemented; prevention is P2. Risk tools differ by country and some are licensed. | PRD §A, F04, B1; BRF 3 | F04 T1 with **clinician-entered** risk result + model name/version chosen from country pack list (candidates to verify: NZ PREDICT-based equations, AU CVD risk guideline calculator, UK QRISK3, IE SCORE2). No calculator. | CV; GV (licensing) |
| G10 | **Patient portal** is a USR module but PRD has no screen or requirement beyond the persona. | USR §5; PRD §2 | S28 patient portal (T2): plan in plain language, appointments, readings, questionnaires (licence-pending placeholders), messages. Proxy (whānau) access shown as configurable. | PD; CV for patient-facing wording |
| G11 | **Rule and medication-monitoring designers vs "no invented rules/thresholds".** USR wants working rule designers; PRD forbids hardcoded clinical rules and editable live thresholds (S18). | USR §9; PRD §D, S18 | Designers edit **structure** (trigger, condition, action, owner, validity, scope). Numeric values are **placeholders** marked "requires governance approval"; demo rules use workflow triggers (e.g. "result missing after N days → task", N placeholder). Approval requires a second user (separation of duties). | CV; GV |
| G12 | **AI breadth.** USR lists 13 AI capabilities; BRF names 4; PRD forbids predictive/diagnostic AI in MVP and "operational analytics" is not in the PRD. | USR §8; PRD §H; BRF 7 | All 13 as fixture simulations with evidence spans and accept/edit/reject; "trend analysis" is descriptive only; "operational analytics" narrates aggregates only; predictive/imaging AI shown as partner roadmap (T4). | CV per capability before production |
| G18 | **BRF says S01–S19 "full P0 interactions"** but S12–S15 are P1 screens in the PRD. | BRF 1; PRD §4 | S12–S14 T2 on journey paths; S15 T1 (G01). | PD *default* |

## 2. Incomplete requirements

| ID | Gap | Proposed resolution | Validation |
|---|---|---|---|
| G13 | Only three SNOMED CT codes are given (84114007, 49436004, 22298006) and ICD-10 I50/I48/I21. | Use these as given. All other concepts are **"DEMO concept, verify against current national edition"** with a visible badge; no claim of validated codes. | GV (terminology), CV |
| G14 | Medicines: no national dictionary codes; PRD forbids encoding doses/thresholds. Realistic medication lists still need doses. | Generic medicine names with fictional dictionary codes. Doses in fixtures are **synthetic display values** labelled "synthetic, not a dosing reference"; target/maximum dose fields are always clinician-entered and empty by default; no auto-titration. Clinician review of fixtures before any demo. | CV |
| G15 | MED-07 MAR and MED-08 IV infusion (P1) are inpatient features with no USR module. | T4 roadmap, disabled with reason. | PD |
| G16 | Paediatric/congenital scope undecided (PRD open decision). | Adult scope; F12 T4. | CV, PD |
| G17 | PRD left-nav list differs from USR's 26 modules. | Reconciled IA in INFORMATION_ARCHITECTURE.md. | *default* |
| G19 | Official registry dictionaries not obtained. | Illustrative mappings only; fields marked unverified. | GV |
| G20 | Ethnicity and equity fields vary by country (e.g. NZ ethnicity standard, Māori data sovereignty). | Country pack holds the ethnicity value set as "requires approved policy"; analytics apply small-cell suppression (placeholder threshold). | GV; co-design |
| G21 | Competitor UIs not accessible beyond marketing material. | Patterns adopted at concept level only; see COMPETITIVE_BENCHMARK §4. | — |
| G22 | CHA2DS2-VASc vs CHA2DS2-VA: guidelines differ by region/version. | Country pack lists allowed tool(s); clinician selects tool + version and enters score; never interchangeable. | CV |
| G23 | No repository, hosting or build location agreed. | Ask Kashif before Gate 4 (see §4). | PD |
| G24 | Irish IHI rollout, UK nation-specific identifiers and national API access not verified. | Country pack labels only; "no real national connectivity" notice. | GV |
| G25 | Charts must be accessible. | Every chart has a data-table toggle and text summary. | — |
| G26 | "Persistent synthetic data" has no backend specified. | Client-side typed store persisted to IndexedDB/localStorage with seed + reset; simulated latency and failure injection for failed-save tests. | *default* |
| G27 | Product name and brand: must be independent of MAHA. | Working name **"Cardioveya"** (set by Kashif 6 Dec 2026; previously "Cardialogy"); original logo mark and palette. | PD |
| G28 | Validated psychosocial / PROM instruments (PHQ-9, GAD-7, KCCQ, MLHFQ, SAQ) need licences. | Instrument shells with name/version/licence status; no item text reproduced; scores entered or pre-seeded fictional. | GV |
| G29 | Critical result escalation owner/SLA undefined. | Configurable owner placeholder; banner "not an emergency reporting channel". | CV |
| G30 | Prescribing authority (does platform own or draft prescriptions) is an open PRD decision. | Prototype models **drafted orders with simulated authorised signature**; external eMAR shown as authority in country pack settings. | PD, CV |

## 3. Assumptions

- A1 Desktop (≥1280 px) and tablet (≥768 px landscape/portrait) only; phone layout not in scope except the patient portal, which is responsive to phone.
- A2 English UI only for the prototype; te reo Māori labels and language-of-care fields are supported in data, not translated UI.
- A3 Single demo tenant with multiple organisations/sites per country pack.
- A4 All "integrations" are in-browser mocks; no network calls except loading the app itself.
- A5 Demo role switching is visible and labelled; no real authentication.

## 4. Decisions needed from Kashif

1. **Design direction** (Gate 3): A, B or C (recommendation: B).
2. **Repository and build location** for Gates 4–7 (e.g. a new private GitHub repository I create, or a folder on your computer).
3. **Scope tiering** (G07) and the added **DEMO-007** patient (G08): confirm or adjust.
4. **Product name** (G27): working name: resolved, "Cardioveya".

## 5. Decision log

| Date | Decision | By |
|---|---|---|
| 6 Dec 2026 | Stop after Gate 3 for design approval (G06) | Kashif (instruction) |
| 6 Dec 2026 | Design direction B · Pathway Lanes approved | Kashif |
| 6 Dec 2026 | Code kept in project folder (cardialogy/app) for now; GitHub later (G23) | Kashif |
| 6 Dec 2026 | All proposed resolutions G01–G30 accepted, including depth tiers T1–T4 (G07), DEMO-007 and journeys J1–J9 (G08), working name Cardialogy (G27). Items marked CV/GV still need clinical or governance validation before production. | Kashif |
| 6 Dec 2026 | Working product name changed from Cardialogy to **Cardioveya** across prototype, documentation and design system (G27). Project folder renamed to `cardioveya/`. | Kashif |
