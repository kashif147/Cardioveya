# Competitive benchmark and differentiators

**Status:** Gate 1 working draft, 6 Dec 2026. **Method:** desk review of public vendor pages, brochures and third-party articles only. No vendor demonstrations, sandbox access, customer interviews or procurement documents were available.

> Vendor statements are advertised functionality, not independently verified capability, regional availability or performance. "Not found" means not found in the sources reviewed, never "absent" (PRD §G).

## 1. What each product appears to do well

| Product | Positioning (as advertised) | Strongest patterns worth learning from | Source |
|---|---|---|---|
| Philips Cardiovascular Workspace / IntelliSpace Cardiovascular | Multimodality cardiology images and reports in one workspace; structured reporting with semi-automated procedure logging; echo built on TOMTEC; AI image analysis; service-line analytics | One workspace across modalities; reports generated from discrete measurements; turnaround-time measurement (acquisition to final report) | [Philips intelligent cardiac care](https://www.usa.philips.com/healthcare/clp/aw/intelligent-cardiac-care), [Cardiovascular Workspace](https://acc.healthcare.philips.com/healthcare/product/HCNOCTN198/undefined) |
| Epic Cupid | EHR-native cardiology: cath, EP, echo, vascular, stress, ECG; orders, scheduling, prep; implant tracking (lot/serial/expiry); preliminary/final/amended/critical result routing; registry capture; operational measures | Result status routing including amended; structured reuse of measurements; implant traceability; order-to-schedule metrics | [Healthcare IT Leaders](https://healthcareitleaders.com/blog/what-is-epic-cupid), [Univ. Iowa Epic support](https://epicsupport.sites.uiowa.edu/epic-resources/cupid) |
| Siemens syngo Dynamics | Cardiovascular imaging, reading, structured reporting templates; data mining with CSV export; "Echo AI" auto-measurements and view classification; side-by-side prior comparison | Side-by-side comparison with prior studies; discrete data for research; customisable report templates | [Siemens syngo Dynamics](https://www.siemens-healthineers.com/en-uk/digital-health-solutions/syngo-dynamics) |
| GE HealthCare MUSE NX | ECG management: serial comparison of current vs prior ECG and measurements; web access across devices and EHRs; criteria-based routing (e.g. QTc alerts); 12SL interpretation algorithm | Serial comparison as a first-class view; rule-based routing of results to the right reader; machine vs reader findings | [GE MUSE NX](https://www.gehealthcare.com/en/products/diagnostic-ecg/muse-nx) |
| Implicity | Vendor-neutral CIED remote monitoring; second-layer filtering of manufacturer alerts (ILR ECG analyser, AF alert management); disconnected-patient reconnection by SMS; billing engine | Second-layer alert filtering; explicit "disconnected patient" state with outreach; aggregation across manufacturers | [Implicity CIED remote monitoring](https://implicity.com/cied-remote-monitoring/) |
| Heartflow | AI coronary CT analysis (FFRct, plaque analysis, PCI planning) within specific intended use | Partner-delivered, regulated AI result attached to a study; clear intended-use boundary | [Heartflow interactive plaque](https://heartflow.com/interactiveplaque), [Cardiovascular Business](https://cardiovascularbusiness.com/topics/artificial-intelligence/updated-heartflow-technology-offers-interactive-features-full-integration-ffr-ct) |
| PaceMate (PaceMateLIVE) | Device clinic: alerts from any vendor sorted by urgency with reason shown; physician-configured urgency per alert type and per patient/practice; pulls EHR meds and problems via FHIR (e.g. AF new vs recurrent, anticoagulation status) | Context-aware alert classification using the EHR problem list and medicines; configurable urgency at several levels; alert-burden analytics by patient/device/vendor | [EP Lab Digest](https://www.hmpgloballearningnetwork.com/site/eplab/feature-story/remote-monitoring-alert-burden-reduction-pacematetmlive-technology) |
| Murj | Vendor-neutral CIED platform; "2-Click Clear" for non-event transmissions; advisory (recall) management; HF monitoring routing; RPM (BP, weight, HR); compliance score and multi-clinic analytics; EHR write-back | Minimal-click clearance of routine items; advisory management cohort; exception-based RPM | [Murj](https://murj.com/llms.txt) |
| Oracle Health | EHR-integrated cardiovascular imaging management with order-linked worklists; structured templates; ECG management (resting, stress, Holter) with trends; AI-assisted image measurement | Worklists bound to orders; ECG trending within the EHR | [Oracle Health cardiology](https://oracle.com/health/service-lines-departments/cardiology) |

## 2. Patterns adopted into the original design (not copied)

1. **Serial comparison as a primary view** (MUSE NX, syngo): every investigation result and echo opens with "compare with prior comparable method" by default.
2. **Status-aware result routing** (Cupid): preliminary, final, amended and critical have distinct visual states and reopen tasks.
3. **Minimal-click clearance of routine work** (Murj "2-click"): worklist rows support review-and-acknowledge in place, with an evidence preview, without opening the full record. Abnormal or amended items cannot be bulk-cleared.
4. **Context-aware triage** (PaceMate): device and monitoring alerts display the relevant problem-list and medication context inline (e.g. anticoagulation status next to an AF episode), but urgency rules are site-configured and labelled as unvalidated in the prototype.
5. **Disconnected / stale data as an explicit state** (Implicity): every feed shows last-received time and a "stale" or "disconnected" badge.
6. **Measurement-to-report reuse** (Philips, Cupid, syngo): structured observations captured once flow into reports, letters and registry staging with provenance.
7. **Partner AI with intended-use labels** (Heartflow): regulated third-party AI outputs are shown as external results with intended-use text, never generated by our platform.

## 3. Proposed differentiators (hypotheses to validate)

| # | Differentiator | Why incumbents may not cover it (unverified) | How the prototype demonstrates it |
|---|---|---|---|
| D1 | One longitudinal record with **concurrent condition pathways** shown as swimlanes, and tasks that deduplicate across pathways while keeping condition links | CVIS products centre on studies and procedures; EHR modules centre on encounters | DEMO-001 HF + AF plans side by side; shared potassium task linked to both |
| D2 | **Closed-loop medication optimisation** across hospital, nurse clinic, pharmacist and GP | Titration is often managed in spreadsheets or notes outside CVIS | Titration workspace with proposal → prescriber sign → monitoring task → GP letter acknowledgement |
| D3 | **Cross-organisation shared care with delivery acknowledgement** | EHR-bound tools stop at the organisation boundary | Shared-care letter tracking (sent, delivered, acknowledged) |
| D4 | **Governed configuration studios** (forms, pathways, rules, registry mappings) with versioning and approval, no code change | Local form changes usually need vendor services | Form designer publishes v1.1; existing responses stay pinned to v1.0 |
| D5 | **Country packs** (NZ, AU, IE, UK) on one canonical model | Major incumbents are US-centric or EHR-bound | Switching country changes identifiers, terminology editions, registry templates, locale |
| D6 | **Evidence-grounded AI** with source spans, uncertainty and accept/edit/reject audit across the workflow | AI in CVIS focuses on image measurement | AI review inbox; every suggestion cites signed sources |
| D7 | **Registry staging from structured care data** with missing-field resolution | Registry entry is often re-keyed | ANZACS-QI style staging with provenance per field |
| D8 | **Vendor-neutral integration layer** for ECG, imaging, device and lab sources rather than replacing them | Incumbent CVIS often wants to be the system of record | Integration monitor with source ownership shown on every result |

## 4. Assumptions that could not be independently verified

- All vendor capability, performance and outcome claims above (e.g. Implicity alert-reduction percentages, Philips turnaround figures).
- Regional availability of each product in NZ, AU, IE and UK.
- Whether incumbents already offer concurrent-pathway views, cross-organisation shared care or governed form designers (not found in public sources, which does not mean absent).
- UI layouts of competitors: only marketing material was reviewed; no screen-level benchmarking was possible.
- Pricing, implementation burden and interface availability.

**Next step (product, not prototype):** scenario-based RFI as described in PRD §G, using the end-to-end journeys in CLINICAL_WORKFLOWS.md.
