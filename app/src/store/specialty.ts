// Gate 5c specialty actions. Same pattern: permission guard → state guard → mutation → timeline + audit.
import type { StoreApi } from 'zustand';
import type { Communication, FeedReview, MdtCase, ProcedureStage, RehabStage, SurveillanceItem, Task, Transmission } from '../domain/types';
import type { Result, Store } from './store';
import { newId } from './ids';

type Set = StoreApi<Store>['setState'];
type Get = StoreApi<Store>['getState'];

export interface SpecialtyActions {
  reviewTransmission: (id: string, disposition: NonNullable<Transmission['disposition']>, note?: string) => Result;
  simulateTransmission: (deviceId: string, kind: Transmission['kind'], duplicateOf?: string) => Result;
  setChecklistItem: (caseId: string, itemId: string, status: 'open' | 'done' | 'na', reason?: string) => Result;
  advanceProcedure: (caseId: string, stage: ProcedureStage, reason?: string) => Result;
  draftDischargeSummary: (caseId: string) => Result & { id?: string };
  advanceRehab: (id: string, stage: RehabStage, opts?: { reason?: string; sessionsPlanned?: number }) => Result;
  recordRehabSession: (id: string, attended: boolean, reason?: string) => Result;
  listMdtCase: (id: string) => Result;
  recordMdtDiscussion: (id: string, d: Pick<MdtCase, 'participants' | 'options' | 'preference' | 'decision' | 'dissent' | 'ownerId' | 'reviewDate'>) => Result;
  signMdt: (id: string) => Result;
  addSurveillance: (input: Pick<SurveillanceItem, 'patientId' | 'planId' | 'test' | 'testLabel' | 'due'>) => Result;
  requestSurveillance: (id: string) => Result;
  cancelSurveillance: (id: string, reason: string) => Result;
  reviewFeed: (feedId: string, action: FeedReview['action'], note?: string) => Result;
  draftLetter: (input: Pick<Communication, 'patientId' | 'kind' | 'to' | 'subject' | 'body' | 'relatedId'>) => Result & { id?: string };
}

const PROC_FLOW: Record<ProcedureStage, ProcedureStage[]> = {
  requested: ['readiness', 'cancelled'], readiness: ['scheduled', 'cancelled'], scheduled: ['in-lab', 'readiness', 'cancelled'],
  'in-lab': ['recovery'], recovery: ['discharged'], discharged: [], cancelled: [],
};
const REHAB_FLOW: Record<RehabStage, RehabStage[]> = {
  referred: ['intake', 'declined', 'withdrawn'], intake: ['active', 'declined', 'withdrawn'], active: ['completed', 'withdrawn'], completed: [], declined: [], withdrawn: [],
};

export function specialtyActions(set: Set, get: Get): SpecialtyActions {
  const now = () => new Date().toISOString();
  const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString();
  const ev = (patientId: string, category: Store['timeline'][number]['category'], title: string, planIds: string[] = [], status?: string, detail?: string) => ({
    id: newId('ev'), patientId, at: now(), category, title, planIds, actor: get().userId, source: { system: 'manual' as const }, status, detail,
  });
  const task = (t: Pick<Task, 'patientId' | 'title' | 'planIds' | 'ownerId' | 'due' | 'priority'> & { relatedId?: string }): Task => ({
    id: newId('t'), status: 'assigned', createdAt: now(), history: [{ at: now(), by: get().userId, action: 'created' }], ...t,
  });
  const fail = (): Result | null => {
    if (get().failNextSave) { set({ failNextSave: false }); return { ok: false, reason: 'Save failed (simulated). Nothing was changed; try again.' }; }
    return null;
  };
  const planOf = (patientId: string, templateId: string) => get().plans.filter((p) => p.patientId === patientId && p.templateId === templateId && p.status === 'active').map((p) => p.id);

  return {
    /* ----- Devices (J4) ----- */
    reviewTransmission: (id, disposition, note) => {
      const s = get();
      const tx = s.transmissions.find((x) => x.id === id); if (!tx) return { ok: false, reason: 'Not found' };
      const g = s.guard('device.review', { patientId: tx.patientId, objectRef: id }); if (!g.ok) return g;
      if (tx.status !== 'new') return { ok: false, reason: 'This transmission has already been reviewed' };
      if (tx.kind === 'alert' && !note?.trim()) return { ok: false, reason: 'Alerts need a full review: record your review note' };
      if (disposition !== 'no-action' && !note?.trim()) return { ok: false, reason: 'Describe the action' };
      const f = fail(); if (f) return f;
      const plans = planOf(tx.patientId, 'tpl-device');
      const label: Record<string, string> = { 'contact-patient': 'Contact patient about device transmission', 'book-clinic': 'Book device clinic', escalate: 'EP review of device alert' };
      set((st) => ({
        transmissions: st.transmissions.map((x) => (x.id === id ? { ...x, status: 'reviewed', disposition, note, reviewedBy: st.userId, reviewedAt: now() } : x)),
        tasks: [
          ...(disposition !== 'no-action' ? [task({ patientId: tx.patientId, title: label[disposition], planIds: plans, ownerId: disposition === 'escalate' ? 'u-walker' : disposition === 'book-clinic' ? 'u-brown' : st.userId, due: inDays(disposition === 'escalate' ? 1 : 7), priority: disposition === 'escalate' ? 'urgent' : 'soon', relatedId: id })] : []),
          ...st.tasks.map((t) => (t.patientId === tx.patientId && t.title === 'Review device interrogation' && t.status !== 'completed' && !st.transmissions.some((o) => o.id !== id && o.patientId === tx.patientId && o.status === 'new')
            ? { ...t, status: 'completed' as const, history: [...t.history, { at: now(), by: st.userId, action: 'completed', reason: 'All transmissions reviewed' }] } : t)),
        ],
        timeline: [ev(tx.patientId, 'device', `Device ${tx.kind} reviewed: ${disposition.replace('-', ' ')}`, plans, 'Reviewed', note), ...st.timeline],
      }));
      s.recordAudit({ action: 'device.review', patientId: tx.patientId, objectRef: id, newValue: disposition, reason: note });
      return { ok: true };
    },

    simulateTransmission: (deviceId, kind, duplicateOf) => {
      const s = get();
      const dev = s.devices.find((x) => x.id === deviceId); if (!dev) return { ok: false, reason: 'Device not found' };
      if (duplicateOf) {
        s.recordAudit({ action: 'integration.duplicate-ignored', patientId: dev.patientId, objectRef: duplicateOf, reason: 'Duplicate device transmission (simulated) ignored' });
        return { ok: true };
      }
      const tx: Transmission = {
        id: newId('tx'), patientId: dev.patientId, deviceId, receivedAt: now(), kind, vendorPriority: kind === 'alert' ? 'high' : 'low',
        summary: kind === 'alert' ? 'Device alert (simulated message, as reported by vendor)' : 'Scheduled transmission (simulated)', items: [{ label: 'Battery longevity', value: '6.4 years (as reported)' }], status: 'new',
      };
      set((st) => ({
        transmissions: [tx, ...st.transmissions],
        feeds: st.feeds.map((f) => (f.id === dev.feedId ? { ...f, lastReceived: now() } : f)),
        timeline: [{ ...ev(dev.patientId, 'device', `Remote transmission received (${dev.serial})`, planOf(dev.patientId, 'tpl-device'), 'New'), actor: undefined, source: { system: 'mock-device' as const, sourceId: tx.id } }, ...st.timeline],
      }));
      s.recordAudit({ action: 'integration.device-transmission', patientId: dev.patientId, objectRef: tx.id });
      return { ok: true };
    },

    /* ----- Procedures and discharge (J3) ----- */
    setChecklistItem: (caseId, itemId, status, reason) => {
      const s = get();
      const pc = s.procedures.find((x) => x.id === caseId); if (!pc) return { ok: false, reason: 'Not found' };
      const g = s.guard('procedure.update', { patientId: pc.patientId, objectRef: caseId }); if (!g.ok) return g;
      if (!['requested', 'readiness'].includes(pc.stage)) return { ok: false, reason: 'The checklist is locked once the case is scheduled; move it back to readiness first' };
      if (status === 'na' && !reason?.trim()) return { ok: false, reason: 'Not applicable needs a reason' };
      set((st) => ({ procedures: st.procedures.map((x) => (x.id === caseId ? { ...x, checklist: x.checklist.map((c) => (c.id === itemId ? { ...c, status, reason: status === 'na' ? reason : undefined, by: st.userId, at: now() } : c)) } : x)) }));
      s.recordAudit({ action: 'procedure.checklist', patientId: pc.patientId, objectRef: `${caseId}:${itemId}`, newValue: status, reason });
      return { ok: true };
    },

    advanceProcedure: (caseId, stage, reason) => {
      const s = get();
      const pc = s.procedures.find((x) => x.id === caseId); if (!pc) return { ok: false, reason: 'Not found' };
      const g = s.guard('procedure.update', { patientId: pc.patientId, objectRef: caseId }); if (!g.ok) return g;
      if (!PROC_FLOW[pc.stage].includes(stage)) return { ok: false, reason: `A case in ${pc.stage} cannot move to ${stage}` };
      if ((stage === 'cancelled' || (pc.stage === 'scheduled' && stage === 'readiness')) && !reason?.trim()) return { ok: false, reason: 'A reason is required' };
      if (stage === 'scheduled') {
        const open = pc.checklist.filter((c) => c.status === 'open');
        if (open.length) return { ok: false, reason: `Not ready: ${open.map((c) => c.label).join('; ')}` };
      }
      if (stage === 'discharged') {
        const com = s.communications.find((c) => c.id === pc.dischargeCommId);
        if (!com || com.status === 'draft') return { ok: false, reason: 'Sign the discharge / shared-care summary before discharge' };
      }
      const f = fail(); if (f) return f;
      set((st) => ({
        procedures: st.procedures.map((x) => (x.id === caseId ? { ...x, stage, scheduledFor: stage === 'scheduled' ? inDays(7) : x.scheduledFor, history: [...x.history, { at: now(), by: st.userId, stage, reason }] } : x)),
        timeline: [ev(pc.patientId, 'procedure', `${pc.procedure}: ${stage}`, pc.planIds, stage, reason), ...st.timeline],
      }));
      s.recordAudit({ action: `procedure.${stage}`, patientId: pc.patientId, objectRef: caseId, oldValue: pc.stage, newValue: stage, reason });
      return { ok: true };
    },

    draftDischargeSummary: (caseId) => {
      const s = get();
      const pc = s.procedures.find((x) => x.id === caseId); if (!pc) return { ok: false, reason: 'Not found' };
      const g = s.guard('letter.send', { patientId: pc.patientId, objectRef: caseId }); if (!g.ok) return g;
      if (pc.dischargeCommId) return { ok: false, reason: 'A summary already exists for this case' };
      const openRec = s.reconciliation.filter((r) => r.patientId === pc.patientId && r.status === 'open');
      if (openRec.length) return { ok: false, reason: `Reconcile medicines first (${openRec.length} item(s) open)` };
      const pid = pc.patientId;
      const dx = s.conditions.filter((c) => c.patientId === pid && c.status === 'active').map((c) => c.label).join('; ');
      const meds = s.medications.filter((m) => m.patientId === pid && m.status === 'active').map((m) => `${m.medicine} ${m.dose} ${m.frequency}`).join('; ');
      const pending = s.orders.filter((o) => o.patientId === pid && ['authorised', 'scheduled', 'in-progress'].includes(o.status)).map((o) => `${o.testLabel} (owner: requester)`).join('; ') || 'None recorded';
      const follow = s.tasks.filter((t) => t.patientId === pid && t.status !== 'completed').map((t) => `${t.title} (${s.users.find((u) => u.id === t.ownerId)?.name ?? t.ownerId})`).join('; ') || 'None recorded';
      const id = newId('com');
      const com: Communication = {
        id, patientId: pid, kind: 'discharge-summary', to: 'Dr K Lim (GP, demo)', subject: `Discharge / shared-care summary: ${pc.procedure}`,
        body: `SYNTHETIC DRAFT (F25), assembled from the record for clinician review.\n\nDiagnoses: ${dx}\nProcedure: ${pc.procedure}\nMedicines on discharge (reconciled): ${meds}\nPending tests: ${pending}\nFollow-up and owners: ${follow}\n\nEdit and confirm before signing.`,
        status: 'draft', createdBy: s.userId, createdAt: now(), history: [{ at: now(), status: 'draft', by: s.userId }], relatedId: caseId,
      };
      set((st) => ({ communications: [com, ...st.communications], procedures: st.procedures.map((x) => (x.id === caseId ? { ...x, dischargeCommId: id } : x)) }));
      s.recordAudit({ action: 'discharge.draft', patientId: pid, objectRef: id });
      return { ok: true, id };
    },

    /* ----- Rehab (J3) ----- */
    advanceRehab: (id, stage, opts = {}) => {
      const s = get();
      const re = s.rehab.find((x) => x.id === id); if (!re) return { ok: false, reason: 'Not found' };
      const g = s.guard('rehab.update', { patientId: re.patientId, objectRef: id }); if (!g.ok) return g;
      if (!REHAB_FLOW[re.stage].includes(stage)) return { ok: false, reason: `Cannot move from ${re.stage} to ${stage}` };
      if (['declined', 'withdrawn'].includes(stage) && !opts.reason?.trim()) return { ok: false, reason: 'A reason is required' };
      if (stage === 'active' && !(opts.sessionsPlanned ?? re.sessionsPlanned)) return { ok: false, reason: 'Enter the planned number of sessions (clinician-set)' };
      if (stage === 'completed' && !re.sessions.some((x) => x.attended)) return { ok: false, reason: 'No attended sessions recorded' };
      set((st) => ({
        rehab: st.rehab.map((x) => (x.id === id ? { ...x, stage, sessionsPlanned: opts.sessionsPlanned ?? x.sessionsPlanned, history: [...x.history, { at: now(), by: st.userId, stage, reason: opts.reason }] } : x)),
        timeline: [ev(re.patientId, 'encounter', `Cardiac rehab ${stage}`, re.planIds, stage, opts.reason), ...st.timeline],
        tasks: stage === 'intake' ? st.tasks.map((t) => (t.patientId === re.patientId && t.title === 'Cardiac rehab referral' && t.status !== 'completed' ? { ...t, status: 'completed' as const, history: [...t.history, { at: now(), by: st.userId, action: 'completed', reason: 'Intake started' }] } : t)) : st.tasks,
      }));
      s.recordAudit({ action: `rehab.${stage}`, patientId: re.patientId, objectRef: id, oldValue: re.stage, newValue: stage, reason: opts.reason });
      return { ok: true };
    },

    recordRehabSession: (id, attended, reason) => {
      const s = get();
      const re = s.rehab.find((x) => x.id === id); if (!re) return { ok: false, reason: 'Not found' };
      const g = s.guard('rehab.update', { patientId: re.patientId, objectRef: id }); if (!g.ok) return g;
      if (re.stage !== 'active') return { ok: false, reason: 'Sessions can be recorded only for an active programme' };
      if (!attended && !reason?.trim()) return { ok: false, reason: 'Record the reason for non-attendance (or "unknown")' };
      set((st) => ({
        rehab: st.rehab.map((x) => (x.id === id ? { ...x, sessions: [...x.sessions, { id: newId('ses'), at: now(), attended, reason, by: st.userId }] } : x)),
        tasks: attended ? st.tasks : [task({ patientId: re.patientId, title: 'Follow up missed rehab session', planIds: re.planIds, ownerId: st.userId, due: inDays(2), priority: 'soon', relatedId: id }), ...st.tasks],
      }));
      s.recordAudit({ action: attended ? 'rehab.session' : 'rehab.session-missed', patientId: re.patientId, objectRef: id, reason });
      return { ok: true };
    },

    /* ----- Heart Team / MDT (J5) ----- */
    listMdtCase: (id) => {
      const s = get();
      const c = s.mdtCases.find((x) => x.id === id); if (!c) return { ok: false, reason: 'Not found' };
      const g = s.guard('plan.activate', { patientId: c.patientId, objectRef: id }); if (!g.ok) return g;
      if (c.status !== 'draft') return { ok: false, reason: 'Already listed' };
      if (!c.question.trim() || !c.evidence.length) return { ok: false, reason: 'Add the question and at least one evidence item' };
      set((st) => ({ mdtCases: st.mdtCases.map((x) => (x.id === id ? { ...x, status: 'listed' } : x)), timeline: [ev(c.patientId, 'decision', 'Listed for Heart Team meeting', planOf(c.patientId, 'tpl-valve'), 'Listed'), ...st.timeline] }));
      s.recordAudit({ action: 'mdt.list', patientId: c.patientId, objectRef: id });
      return { ok: true };
    },

    recordMdtDiscussion: (id, dd) => {
      const s = get();
      const c = s.mdtCases.find((x) => x.id === id); if (!c) return { ok: false, reason: 'Not found' };
      const g = s.guard('assessment.sign', { patientId: c.patientId, objectRef: id }); if (!g.ok) return g;
      if (c.status !== 'listed' && c.status !== 'discussed') return { ok: false, reason: 'List the case for a meeting first' };
      const roles = dd.participants.map((p) => s.users.find((u) => u.id === p)?.role);
      const missing: string[] = [];
      if (dd.participants.length < 2) missing.push('at least two participants');
      if (!roles.some((r) => r === 'consultant' || r === 'interventional')) missing.push('a consultant or interventional cardiologist');
      if (!dd.options?.trim()) missing.push('options discussed');
      if (!dd.preference?.trim()) missing.push('patient preference (or why not assessed)');
      if (!dd.decision?.trim()) missing.push('decision');
      if (!dd.ownerId) missing.push('owner');
      if (!dd.reviewDate) missing.push('review date');
      if (missing.length) return { ok: false, reason: `Missing: ${missing.join(', ')}` };
      set((st) => ({ mdtCases: st.mdtCases.map((x) => (x.id === id ? { ...x, ...dd, status: 'discussed' } : x)) }));
      s.recordAudit({ action: 'mdt.record', patientId: c.patientId, objectRef: id });
      return { ok: true };
    },

    signMdt: (id) => {
      const s = get();
      const c = s.mdtCases.find((x) => x.id === id); if (!c) return { ok: false, reason: 'Not found' };
      const g = s.guard('mdt.sign', { patientId: c.patientId, objectRef: id }); if (!g.ok) return g;
      if (c.status !== 'discussed') return { ok: false, reason: 'Record the discussion before signing' };
      const f = fail(); if (f) return f;
      const plans = planOf(c.patientId, 'tpl-valve');
      const letter: Communication = {
        id: newId('com'), patientId: c.patientId, kind: 'gp-letter', to: 'Dr K Lim (GP, demo)', subject: 'Heart Team decision',
        body: `Synthetic draft. Question: ${c.question}\nDecision: ${c.decision}\nPatient preference: ${c.preference}\nDissent: ${c.dissent || 'None recorded'}\nReview: ${c.reviewDate}`,
        status: 'draft', createdBy: s.userId, createdAt: now(), history: [{ at: now(), status: 'draft', by: s.userId }], relatedId: id,
      };
      set((st) => ({
        mdtCases: st.mdtCases.map((x) => (x.id === id ? { ...x, status: 'signed', signedBy: st.userId, signedAt: now() } : x)),
        tasks: [
          task({ patientId: c.patientId, title: 'Act on Heart Team decision', planIds: plans, ownerId: c.ownerId!, due: inDays(7), priority: 'soon', relatedId: id }),
          ...st.tasks.map((t) => (t.patientId === c.patientId && t.title === 'Prepare Heart Team case' && t.status !== 'completed' ? { ...t, status: 'completed' as const, history: [...t.history, { at: now(), by: st.userId, action: 'completed', reason: 'Decision signed' }] } : t)),
        ],
        communications: [letter, ...st.communications],
        timeline: [ev(c.patientId, 'decision', 'Heart Team decision signed', plans, 'Signed', c.decision), ...st.timeline],
      }));
      s.recordAudit({ action: 'mdt.sign', patientId: c.patientId, objectRef: id, newValue: c.decision });
      return { ok: true };
    },

    /* ----- Cardio-oncology surveillance (J6) ----- */
    addSurveillance: (input) => {
      const s = get();
      const g = s.guard('investigation.order', { patientId: input.patientId }); if (!g.ok) return g;
      if (!input.due) return { ok: false, reason: 'Enter a due date (clinician-set; none is suggested)' };
      const item: SurveillanceItem = { ...input, id: newId('sv'), setBy: s.userId, status: 'planned' };
      set((st) => ({ surveillance: [...st.surveillance, item], timeline: [ev(input.patientId, 'plan', `Surveillance planned: ${input.testLabel}`, [input.planId], 'Planned'), ...st.timeline] }));
      s.recordAudit({ action: 'surveillance.add', patientId: input.patientId, objectRef: item.id, newValue: `${input.test} due ${input.due}` });
      return { ok: true };
    },

    requestSurveillance: (id) => {
      const s = get();
      const it = s.surveillance.find((x) => x.id === id); if (!it) return { ok: false, reason: 'Not found' };
      if (it.status !== 'planned') return { ok: false, reason: 'Already requested' };
      const r = s.placeOrder({ patientId: it.patientId, test: it.test, testLabel: it.testLabel, reason: 'Cardio-oncology surveillance (planned)', priority: 'routine', planIds: [it.planId] });
      if (!r.ok) return r;
      set((st) => ({ surveillance: st.surveillance.map((x) => (x.id === id ? { ...x, status: 'requested', orderId: r.id } : x)) }));
      return { ok: true };
    },

    cancelSurveillance: (id, reason) => {
      const s = get();
      const it = s.surveillance.find((x) => x.id === id); if (!it) return { ok: false, reason: 'Not found' };
      const g = s.guard('investigation.order', { patientId: it.patientId, objectRef: id }); if (!g.ok) return g;
      if (!reason.trim()) return { ok: false, reason: 'A reason is required' };
      set((st) => ({ surveillance: st.surveillance.map((x) => (x.id === id ? { ...x, status: 'cancelled', reason } : x)) }));
      s.recordAudit({ action: 'surveillance.cancel', patientId: it.patientId, objectRef: id, reason });
      return { ok: true };
    },

    draftLetter: (input) => {
      const s = get();
      const g = s.guard('letter.send', { patientId: input.patientId }); if (!g.ok) return g;
      if (!input.body.trim() || !input.subject.trim()) return { ok: false, reason: 'Subject and body are required' };
      const com: Communication = { ...input, id: newId('com'), status: 'draft', createdBy: s.userId, createdAt: now(), history: [{ at: now(), status: 'draft', by: s.userId }] };
      set((st) => ({ communications: [com, ...st.communications] }));
      s.recordAudit({ action: 'communication.draft', patientId: input.patientId, objectRef: com.id });
      return { ok: true, id: com.id };
    },

    /* ----- Remote monitoring review (F24, S24) ----- */
    reviewFeed: (feedId, action, note) => {
      const s = get();
      const feed = s.feeds.find((f) => f.id === feedId); if (!feed) return { ok: false, reason: 'Not found' };
      const g = s.guard('monitoring.review', { patientId: feed.patientId, objectRef: feedId }); if (!g.ok) return g;
      if (action !== 'no-action' && !note?.trim()) return { ok: false, reason: 'Describe the contact or escalation' };
      const last = s.feedReviews.filter((r) => r.feedId === feedId).sort((a, b) => b.at.localeCompare(a.at))[0];
      const seen = s.observations.filter((o) => o.patientId === feed.patientId && o.source.system === feed.source && (!last || o.recordedTime > last.at)).length;
      const rv: FeedReview = { id: newId('frv'), feedId, patientId: feed.patientId, at: now(), by: s.userId, action, note, readingsSeen: seen };
      set((st) => ({
        feedReviews: [rv, ...st.feedReviews],
        tasks: action === 'escalated' ? [task({ patientId: feed.patientId, title: `Clinician review of home readings (${feed.label})`, planIds: st.plans.filter((p) => p.patientId === feed.patientId && p.status === 'active').map((p) => p.id), ownerId: 'u-walker', due: inDays(1), priority: 'urgent', relatedId: rv.id }), ...st.tasks] : st.tasks,
        timeline: [ev(feed.patientId, 'monitoring', `${feed.label} reviewed: ${action.replace('-', ' ')}`, [], 'Reviewed', note), ...st.timeline],
      }));
      s.recordAudit({ action: 'monitoring.review', patientId: feed.patientId, objectRef: feedId, newValue: action, reason: note });
      return { ok: true };
    },
  };
}

