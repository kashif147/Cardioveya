// Gate 5 clinical actions. Every action: permission guard → state guard → mutation → timeline + audit.
import type { StoreApi } from 'zustand';
import type {
  CarePlan, Communication, Condition, DiagnosticOrder, DiagnosticReport, MedicationChange, MedicationRequest, Observation, Referral, Task,
} from '../domain/types';
import type { Result, Store } from './store';
import { newId } from './ids';

type Set = StoreApi<Store>['setState'];
type Get = StoreApi<Store>['getState'];

export type ReferralAction = 'triage' | 'accept' | 'info-requested' | 'redirect' | 'decline' | 'book' | 'complete' | 'cancel';

const REFERRAL_FLOW: Record<Referral['state'], ReferralAction[]> = {
  received: ['triage', 'accept', 'info-requested', 'redirect', 'decline', 'cancel'],
  triage: ['accept', 'info-requested', 'redirect', 'decline', 'cancel'],
  'info-requested': ['triage', 'accept', 'decline', 'cancel'],
  accepted: ['book', 'cancel'],
  booked: ['complete', 'cancel'],
  redirected: [],
  declined: [],
  completed: [],
  cancelled: [],
};
const NEXT_STATE: Record<ReferralAction, Referral['state']> = {
  triage: 'triage', accept: 'accepted', 'info-requested': 'info-requested', redirect: 'redirected', decline: 'declined', book: 'booked', complete: 'completed', cancel: 'cancelled',
};

/** Demo medicine → class map used only for nurse-practitioner scope checks. */
export const MED_CLASS: Record<string, string> = {
  Bisoprolol: 'beta-blocker', 'Metoprolol succinate': 'beta-blocker', Furosemide: 'diuretic', Spironolactone: 'MRA', 'Sacubitril/valsartan': 'ACEi/ARB/ARNI',
  Apixaban: 'anticoagulant', Dapagliflozin: 'SGLT2i', Aspirin: 'antiplatelet', Ticagrelor: 'antiplatelet', Atorvastatin: 'lipid', Amlodipine: 'BP',
};

export interface ClinicalActions {
  actOnReferral: (id: string, action: ReferralAction, opts?: { reason?: string; urgency?: Referral['urgencyAssigned']; ownerId?: string; appointment?: string }) => Result;
  addCondition: (patientId: string, c: Pick<Condition, 'label' | 'code' | 'certainty' | 'onset'>) => Result;
  resolveCondition: (conditionId: string, reason: string) => Result;
  activatePlan: (input: { patientId: string; templateId: string; version: string; conditionIds: string[]; goals: string[]; nextReview?: string }) => Result & { id?: string };
  changePlanStatus: (planId: string, status: CarePlan['status'], reason: string) => Result;
  addGoal: (planId: string, text: string) => Result;
  setGoalStatus: (planId: string, goalId: string, status: 'achieved' | 'changed', reason: string) => Result;
  resolveReconciliation: (itemId: string, resolution: string, reason: string) => Result;
  proposeChange: (input: Omit<MedicationChange, 'id' | 'status' | 'proposedBy' | 'proposedAt' | 'acknowledgedFlags'>) => Result & { id?: string };
  signChange: (id: string, shownFlags: string[], acknowledgedFlags: string[]) => Result;
  returnChange: (id: string, reason: string) => Result;
  placeOrder: (input: { patientId: string; test: string; testLabel: string; reason: string; priority: DiagnosticOrder['priority']; planIds: string[] }) => Result & { id?: string };
  simulateResult: (orderId: string, kind: 'preliminary' | 'final' | 'amended', duplicate?: boolean) => Result;
  acknowledgeReport: (reportId: string) => Result;
  advanceCommunication: (id: string, status: Communication['status']) => Result;
}

export function clinicalActions(set: Set, get: Get): ClinicalActions {
  const now = () => new Date().toISOString();
  const user = () => { const s = get(); return s.users.find((u) => u.id === s.userId)!; };
  const event = (patientId: string, category: Store['timeline'][number]['category'], title: string, planIds: string[] = [], status?: string, detail?: string) => ({
    id: newId('ev'), patientId, at: now(), category, title, planIds, actor: get().userId, source: { system: 'manual' as const }, status, detail,
  });
  const mkTask = (t: Pick<Task, 'patientId' | 'title' | 'planIds' | 'ownerId' | 'due' | 'priority'> & { relatedId?: string }): Task => ({
    id: newId('t'), status: 'assigned', createdAt: now(), history: [{ at: now(), by: get().userId, action: 'created' }], ...t,
  });
  const failIfRequested = (): Result | null => {
    if (get().failNextSave) { set({ failNextSave: false }); return { ok: false, reason: 'Save failed (simulated). Nothing was changed; try again.' }; }
    return null;
  };

  return {
    actOnReferral: (id, action, opts = {}) => {
      const s = get();
      const r = s.referrals.find((x) => x.id === id);
      if (!r) return { ok: false, reason: 'Referral not found' };
      // Administrators may route to triage or request information; clinical decisions need referral.triage.
      const adminAllowed = user().role === 'admin' && (action === 'triage' || action === 'info-requested' || action === 'book');
      if (!adminAllowed) { const g = s.guard('referral.triage', { patientId: r.patientId, objectRef: id }); if (!g.ok) return g; }
      if (!REFERRAL_FLOW[r.state].includes(action)) return { ok: false, reason: `A ${r.state} referral cannot be moved to "${action}".` };
      if (['redirect', 'decline', 'cancel', 'info-requested'].includes(action) && !opts.reason?.trim()) return { ok: false, reason: 'A reason is required' };
      if (action === 'accept' && !opts.urgency) return { ok: false, reason: 'Assign an urgency before accepting' };
      const f = failIfRequested(); if (f) return f;
      const next = NEXT_STATE[action];
      set((st) => ({
        referrals: st.referrals.map((x) => x.id === id ? { ...x, state: next, urgencyAssigned: opts.urgency ?? x.urgencyAssigned, ownerId: opts.ownerId ?? x.ownerId, history: [...x.history, { at: now(), by: st.userId, action: next, reason: opts.reason ?? opts.appointment }] } : x),
        timeline: [event(r.patientId, 'referral', `Referral ${next}: ${r.reason}`, [], next, opts.reason), ...st.timeline],
        tasks: action === 'accept' ? [mkTask({ patientId: r.patientId, title: 'Book first appointment', planIds: [], ownerId: 'u-brown', due: new Date(Date.now() + 3 * 864e5).toISOString(), priority: opts.urgency === 'urgent' ? 'urgent' : 'routine', relatedId: id }), ...st.tasks] : st.tasks,
      }));
      s.recordAudit({ action: `referral.${next}`, patientId: r.patientId, objectRef: id, oldValue: r.state, newValue: next, reason: opts.reason });
      return { ok: true };
    },

    addCondition: (patientId, c) => {
      const s = get();
      const g = s.guard('assessment.sign', { patientId }); if (!g.ok) return g;
      if (!c.label.trim()) return { ok: false, reason: 'Choose a condition' };
      const dup = s.conditions.find((x) => x.patientId === patientId && x.code.code === c.code.code && x.status === 'active');
      if (dup) return { ok: false, reason: `${dup.label} is already on the active problem list` };
      const cond: Condition = { id: newId('c'), patientId, status: 'active', owner: s.userId, source: { system: 'manual' }, ...c };
      set((st) => ({ conditions: [...st.conditions, cond], timeline: [event(patientId, 'decision', `Problem added: ${c.label} (${c.certainty})`), ...st.timeline] }));
      s.recordAudit({ action: 'condition.add', patientId, objectRef: cond.id, newValue: `${c.code.system} ${c.code.code}` });
      return { ok: true };
    },

    resolveCondition: (conditionId, reason) => {
      const s = get();
      const c = s.conditions.find((x) => x.id === conditionId); if (!c) return { ok: false, reason: 'Not found' };
      const g = s.guard('assessment.sign', { patientId: c.patientId }); if (!g.ok) return g;
      if (!reason.trim()) return { ok: false, reason: 'A reason is required' };
      set((st) => ({ conditions: st.conditions.map((x) => (x.id === conditionId ? { ...x, status: 'resolved' } : x)), timeline: [event(c.patientId, 'decision', `Problem resolved: ${c.label}`, [], 'Resolved', reason), ...st.timeline] }));
      s.recordAudit({ action: 'condition.resolve', patientId: c.patientId, objectRef: conditionId, oldValue: 'active', newValue: 'resolved', reason });
      return { ok: true };
    },

    activatePlan: ({ patientId, templateId, version, conditionIds, goals, nextReview }) => {
      const s = get();
      const g = s.guard('plan.activate', { patientId, objectRef: templateId }); if (!g.ok) return g;
      const tpl = s.planTemplates.find((t) => t.templateId === templateId && t.version === version);
      if (!tpl || tpl.status !== 'published') return { ok: false, reason: 'Only published template versions can be activated' };
      if (!conditionIds.length) return { ok: false, reason: 'Link at least one condition' };
      if (s.plans.some((p) => p.patientId === patientId && p.templateId === templateId && p.status === 'active')) return { ok: false, reason: `An active ${tpl.title} plan already exists for this patient` };
      const f = failIfRequested(); if (f) return f;
      const id = newId('pl');
      const used = new Set(s.plans.filter((p) => p.patientId === patientId).map((p) => p.lane));
      const lane = [0, 1, 2, 3, 4, 5].find((n) => !used.has(n)) ?? 0;
      const plan: CarePlan = {
        id, patientId, templateId, templateVersion: version, title: tpl.title, conditionIds, status: 'active', owner: s.userId, start: now(), nextReview, lane,
        goals: goals.filter((x) => x.trim()).map((text) => ({ id: newId('g'), text, setBy: s.userId, at: now(), status: 'active' as const })),
      };
      // Default tasks; deduplicate against open tasks with the same title (link the new plan instead of duplicating).
      let tasks = [...s.tasks];
      const created: Task[] = [];
      for (const dt of tpl.defaultTasks) {
        const existing = tasks.find((t) => t.patientId === patientId && t.status !== 'completed' && t.title === dt.title);
        if (existing) { tasks = tasks.map((t) => (t.id === existing.id ? { ...t, planIds: [...new Set([...t.planIds, id])] } : t)); continue; }
        const owner = s.users.find((u) => u.role === dt.ownerRole)?.id ?? s.userId;
        created.push(mkTask({ patientId, title: dt.title, planIds: [id], ownerId: owner, due: new Date(Date.now() + dt.dueInDays * 864e5).toISOString(), priority: 'routine' }));
      }
      set((st) => ({ plans: [...st.plans, plan], tasks: [...created, ...tasks], timeline: [event(patientId, 'plan', `${tpl.title} plan v${version} activated`, [id], 'Active'), ...st.timeline] }));
      s.recordAudit({ action: 'plan.activate', patientId, objectRef: `${templateId}@${version}:${id}` });
      return { ok: true, id };
    },

    changePlanStatus: (planId, status, reason) => {
      const s = get();
      const p = s.plans.find((x) => x.id === planId); if (!p) return { ok: false, reason: 'Not found' };
      const g = s.guard('plan.activate', { patientId: p.patientId, objectRef: planId }); if (!g.ok) return g;
      if (!reason.trim()) return { ok: false, reason: 'A reason is required for plan status changes' };
      const allowed: Record<CarePlan['status'], CarePlan['status'][]> = { draft: ['active', 'closed'], active: ['paused', 'completed', 'closed'], paused: ['active', 'closed'], completed: [], closed: [] };
      if (!allowed[p.status].includes(status)) return { ok: false, reason: `Cannot move a ${p.status} plan to ${status}` };
      set((st) => ({ plans: st.plans.map((x) => (x.id === planId ? { ...x, status } : x)), timeline: [event(p.patientId, 'plan', `${p.title} plan ${status}`, [planId], status, reason), ...st.timeline] }));
      s.recordAudit({ action: `plan.${status}`, patientId: p.patientId, objectRef: planId, oldValue: p.status, newValue: status, reason });
      return { ok: true };
    },

    addGoal: (planId, text) => {
      const s = get();
      const p = s.plans.find((x) => x.id === planId); if (!p) return { ok: false, reason: 'Not found' };
      const g = s.guard('assessment.sign', { patientId: p.patientId }); if (!g.ok) return g;
      if (!text.trim()) return { ok: false, reason: 'Enter the goal as agreed with the patient' };
      set((st) => ({ plans: st.plans.map((x) => (x.id === planId ? { ...x, goals: [...x.goals, { id: newId('g'), text, setBy: st.userId, at: now(), status: 'active' }] } : x)) }));
      s.recordAudit({ action: 'goal.add', patientId: p.patientId, objectRef: planId, newValue: text });
      return { ok: true };
    },

    setGoalStatus: (planId, goalId, status, reason) => {
      const s = get();
      const p = s.plans.find((x) => x.id === planId); if (!p) return { ok: false, reason: 'Not found' };
      const g = s.guard('assessment.sign', { patientId: p.patientId }); if (!g.ok) return g;
      if (!reason.trim()) return { ok: false, reason: 'A reason is required' };
      // History is kept: the goal is marked, never rewritten (PLN-03).
      set((st) => ({ plans: st.plans.map((x) => (x.id === planId ? { ...x, goals: x.goals.map((gl) => (gl.id === goalId ? { ...gl, status } : gl)) } : x)), timeline: [event(p.patientId, 'plan', `Goal ${status}`, [planId], status, reason), ...st.timeline] }));
      s.recordAudit({ action: `goal.${status}`, patientId: p.patientId, objectRef: goalId, reason });
      return { ok: true };
    },

    resolveReconciliation: (itemId, resolution, reason) => {
      const s = get();
      const it = s.reconciliation.find((x) => x.id === itemId); if (!it) return { ok: false, reason: 'Not found' };
      const g = s.guard('medication.propose', { patientId: it.patientId, objectRef: itemId }); if (!g.ok) return g;
      if (!resolution || !reason.trim()) return { ok: false, reason: 'Choose a resolution and give a reason' };
      const f = failIfRequested(); if (f) return f;
      set((st) => ({
        reconciliation: st.reconciliation.map((x) => (x.id === itemId ? { ...x, status: 'resolved', resolution, reason, resolvedBy: st.userId, resolvedAt: now() } : x)),
        timeline: [event(it.patientId, 'medication', `Reconciliation resolved: ${it.medicine} (${resolution})`, [], 'Resolved', reason), ...st.timeline],
        medications: st.medications.map((m) => (m.patientId === it.patientId && m.medicine === it.medicine && m.flags ? { ...m, flags: m.flags.filter((fl) => !/discrepancy/i.test(fl)) } : m)),
      }));
      s.recordAudit({ action: 'medication.reconcile', patientId: it.patientId, objectRef: itemId, newValue: resolution, reason });
      return { ok: true };
    },

    proposeChange: (input) => {
      const s = get();
      const g = s.guard('medication.propose', { patientId: input.patientId }); if (!g.ok) return g;
      if (!input.toDose.trim() || !input.rationale.trim()) return { ok: false, reason: 'Enter the proposed dose and a rationale (clinician-entered; nothing is suggested)' };
      if (s.medicationChanges.some((c) => c.medicationId === input.medicationId && (c.status === 'review' || c.status === 'draft'))) return { ok: false, reason: 'There is already an open proposal for this medicine' };
      const id = newId('mc');
      const mc: MedicationChange = { ...input, id, status: 'review', proposedBy: s.userId, proposedAt: now(), acknowledgedFlags: [] };
      set((st) => ({
        medicationChanges: [mc, ...st.medicationChanges],
        tasks: [mkTask({ patientId: input.patientId, title: `Sign medication change (${input.medicine.toLowerCase()})`, planIds: st.medications.find((m) => m.id === input.medicationId)?.indications ?? [], ownerId: 'u-walker', due: now(), priority: 'soon', relatedId: id }), ...st.tasks],
        timeline: [event(input.patientId, 'medication', `${input.medicine} change proposed`, [], 'In review', input.rationale), ...st.timeline],
      }));
      s.recordAudit({ action: 'medication.propose', patientId: input.patientId, objectRef: id, oldValue: `${input.fromDose} ${input.fromFrequency}`, newValue: `${input.toDose} ${input.toFrequency}` });
      return { ok: true, id };
    },

    signChange: (id, shownFlags, acknowledgedFlags) => {
      const s = get();
      const mc = s.medicationChanges.find((x) => x.id === id); if (!mc) return { ok: false, reason: 'Not found' };
      const g = s.guard('medication.sign', { patientId: mc.patientId, objectRef: id }); if (!g.ok) return g;
      const u = user();
      if (u.role === 'nurse-practitioner' && !u.scope?.includes(MED_CLASS[mc.medicine] ?? '')) {
        const reason = `${mc.medicine} is outside this nurse practitioner's demo prescribing scope`;
        s.recordAudit({ action: 'medication.sign', patientId: mc.patientId, objectRef: id, outcome: 'denied', reason });
        return { ok: false, reason };
      }
      if (mc.status !== 'review') return { ok: false, reason: `Only changes in review can be signed (this one is ${mc.status})` };
      const missing = shownFlags.filter((f) => !acknowledgedFlags.includes(f));
      if (missing.length) return { ok: false, reason: `Acknowledge all ${shownFlags.length} checks before signing` };
      const f = failIfRequested(); if (f) return f;
      const old = s.medications.find((m) => m.id === mc.medicationId)!;
      const newMed: MedicationRequest = { ...old, id: newId('m'), dose: mc.toDose, frequency: mc.toFrequency, status: 'active', start: now(), prescriberId: u.id, supersedes: old.id, flags: [] };
      const gp: Communication | null = mc.notifyGp ? {
        id: newId('com'), patientId: mc.patientId, kind: 'gp-letter', to: 'Dr K Lim (GP, demo)', subject: `${mc.medicine} change`,
        body: `Synthetic draft: ${mc.medicine} changed from ${mc.fromDose} ${mc.fromFrequency} to ${mc.toDose} ${mc.toFrequency}. Reason: ${mc.rationale} Monitoring: ${mc.monitoring.title}.`,
        status: 'draft', createdBy: u.id, createdAt: now(), history: [{ at: now(), status: 'draft', by: u.id }], relatedId: id,
      } : null;
      set((st) => ({
        medicationChanges: st.medicationChanges.map((x) => (x.id === id ? { ...x, status: 'signed', signedBy: u.id, signedAt: now(), acknowledgedFlags, newMedicationId: newMed.id } : x)),
        medications: [newMed, ...st.medications.map((m) => (m.id === old.id ? { ...m, status: 'superseded' as const } : m))],
        tasks: [
          mkTask({ patientId: mc.patientId, title: mc.monitoring.title, planIds: old.indications, ownerId: mc.monitoring.ownerId, due: mc.monitoring.due, priority: 'routine', relatedId: id }),
          ...st.tasks.map((t) => (t.relatedId === id || (t.patientId === mc.patientId && /^Sign medication change/.test(t.title) && t.status !== 'completed') ? { ...t, status: 'completed' as const, history: [...t.history, { at: now(), by: u.id, action: 'completed', reason: 'Change signed' }] } : t)),
        ],
        communications: gp ? [gp, ...st.communications] : st.communications,
        timeline: [event(mc.patientId, 'medication', `${mc.medicine} ${mc.fromDose} → ${mc.toDose} signed; previous order superseded`, old.indications, 'Signed', mc.rationale), ...st.timeline],
      }));
      s.recordAudit({ action: 'medication.sign', patientId: mc.patientId, objectRef: id, oldValue: `${old.id} ${old.dose}`, newValue: `${newMed.id} ${newMed.dose}`, reason: acknowledgedFlags.length ? `Acknowledged: ${acknowledgedFlags.join('; ')}` : undefined });
      return { ok: true };
    },

    returnChange: (id, reason) => {
      const s = get();
      const mc = s.medicationChanges.find((x) => x.id === id); if (!mc) return { ok: false, reason: 'Not found' };
      const g = s.guard('medication.sign', { patientId: mc.patientId, objectRef: id }); if (!g.ok) return g;
      if (!reason.trim()) return { ok: false, reason: 'A reason is required' };
      set((st) => ({
        medicationChanges: st.medicationChanges.map((x) => (x.id === id ? { ...x, status: 'returned', returnReason: reason } : x)),
        tasks: [mkTask({ patientId: mc.patientId, title: `Revise returned ${mc.medicine.toLowerCase()} proposal`, planIds: [], ownerId: mc.proposedBy, due: now(), priority: 'soon', relatedId: id }), ...st.tasks],
        timeline: [event(mc.patientId, 'medication', `${mc.medicine} change returned to proposer`, [], 'Returned', reason), ...st.timeline],
      }));
      s.recordAudit({ action: 'medication.return', patientId: mc.patientId, objectRef: id, reason });
      return { ok: true };
    },

    placeOrder: ({ patientId, test, testLabel, reason, priority, planIds }) => {
      const s = get();
      const g = s.guard('investigation.order', { patientId, objectRef: test }); if (!g.ok) return g;
      if (!reason.trim()) return { ok: false, reason: 'A reason for the request is required' };
      const f = failIfRequested(); if (f) return f;
      const id = newId('ord');
      const order: DiagnosticOrder = { id, patientId, test, testLabel, reason, priority, requesterId: s.userId, requestedAt: now(), status: 'authorised', accession: `DEMO-${Math.floor(Math.random() * 90000 + 10000)}`, planIds };
      set((st) => ({ orders: [order, ...st.orders], timeline: [event(patientId, 'result', `${testLabel} requested`, planIds, 'Requested', reason), ...st.timeline] }));
      s.recordAudit({ action: 'order.place', patientId, objectRef: id, newValue: `${test} ${testLabel}` });
      return { ok: true, id };
    },

    simulateResult: (orderId, kind, duplicate) => {
      const s = get();
      const o = s.orders.find((x) => x.id === orderId); if (!o) return { ok: false, reason: 'Order not found' };
      const latest = s.reports.filter((r) => r.orderId === orderId).sort((a, b) => b.version - a.version)[0];
      if (duplicate && latest) {
        // Idempotent import: same message id again is recorded as duplicate and ignored.
        s.recordAudit({ action: 'integration.duplicate-ignored', patientId: o.patientId, objectRef: latest.id, reason: 'Duplicate result message (simulated) ignored' });
        return { ok: true };
      }
      if (kind === 'amended' && (!latest || latest.status === 'preliminary')) return { ok: false, reason: 'An amendment needs a final result first' };
      if (kind === 'preliminary' && latest) return { ok: false, reason: 'A result already exists' };
      const items = mockItems(o.test, kind, latest);
      const rep: DiagnosticReport = {
        id: newId('rep'), orderId, patientId: o.patientId, test: o.test, status: kind, version: (latest?.version ?? 0) + 1, issuedAt: now(), items,
        conclusion: kind === 'amended' ? 'Amended by laboratory (simulated): value corrected.' : kind === 'final' ? 'Final result (simulated).' : 'Preliminary result (simulated).',
        source: { system: o.test === 'D10' ? 'mock-lis' : o.test === 'D01' ? 'mock-ecg' : 'mock-pacs', sourceId: o.accession },
        viewerLink: o.test === 'D10' ? undefined : `mock-source://${o.accession}`, previousVersionId: latest?.id,
      };
      const obs: Observation[] = items.map((i) => ({
        id: newId('o'), patientId: o.patientId, code: i.code, label: i.label, value: i.value, nonValue: i.value === null ? 'unknown' : undefined, unit: i.unit,
        clinicalTime: o.requestedAt, recordedTime: now(), source: { system: rep.source.system, sourceId: rep.id }, status: kind,
        amends: kind === 'amended' ? s.observations.find((x) => x.source.sourceId === latest?.id && x.code === i.code)?.id : undefined,
      }));
      const review = kind !== 'preliminary' ? mkTask({ patientId: o.patientId, title: `${kind === 'amended' ? 'Review AMENDED result' : 'Review result'}: ${o.testLabel}`, planIds: o.planIds, ownerId: o.requesterId, due: now(), priority: kind === 'amended' ? 'soon' : 'routine', relatedId: rep.id }) : null;
      set((st) => ({
        reports: [rep, ...st.reports],
        // Superseded observations are kept (amendment chain), not deleted.
        observations: [...st.observations.filter((x) => !(x.source.sourceId === o.accession && x.value === null && x.patientId === o.patientId && kind !== 'preliminary')), ...obs],
        orders: st.orders.map((x) => (x.id === orderId ? { ...x, status: kind === 'preliminary' ? 'in-progress' : 'completed' } : x)),
        tasks: review ? [review, ...st.tasks] : st.tasks,
        timeline: [{ ...event(o.patientId, 'result', `${o.testLabel}: ${kind} result received`, o.planIds, kind), source: { system: rep.source.system, sourceId: rep.id }, actor: undefined }, ...st.timeline],
      }));
      s.recordAudit({ action: `result.${kind}`, patientId: o.patientId, objectRef: rep.id, reason: 'Simulated source message' });
      return { ok: true };
    },

    acknowledgeReport: (reportId) => {
      const s = get();
      const r = s.reports.find((x) => x.id === reportId); if (!r) return { ok: false, reason: 'Not found' };
      const g = s.guard('result.acknowledge', { patientId: r.patientId, objectRef: reportId }); if (!g.ok) return g;
      if (r.status === 'preliminary') return { ok: false, reason: 'Preliminary results cannot be acknowledged as final; wait for the final result' };
      if (r.acknowledgedBy) return { ok: false, reason: 'Already acknowledged' };
      set((st) => ({
        reports: st.reports.map((x) => (x.id === reportId ? { ...x, acknowledgedBy: st.userId, acknowledgedAt: now() } : x)),
        tasks: st.tasks.map((t) => (t.relatedId === reportId && t.status !== 'completed' ? { ...t, status: 'completed', history: [...t.history, { at: now(), by: st.userId, action: 'completed', reason: 'Result acknowledged' }] } : t)),
        timeline: [event(r.patientId, 'result', `Result acknowledged (${r.status}, v${r.version})`, [], 'Acknowledged'), ...st.timeline],
      }));
      s.recordAudit({ action: 'result.acknowledge', patientId: r.patientId, objectRef: reportId });
      return { ok: true };
    },

    advanceCommunication: (id, status) => {
      const s = get();
      const c = s.communications.find((x) => x.id === id); if (!c) return { ok: false, reason: 'Not found' };
      if (status === 'signed' || status === 'sent') { const g = s.guard('letter.send', { patientId: c.patientId, objectRef: id }); if (!g.ok) return g; }
      // External specialist (e.g. oncology) acknowledgement arrives from a mock system; a clinician records it.
      if (status === 'acknowledged' && c.kind === 'specialist-letter') { const g = s.guard('letter.send', { patientId: c.patientId, objectRef: id }); if (!g.ok) return g; }
      else if (status === 'acknowledged' && user().role !== 'gp') {
        const reason = 'Only the receiving GP can acknowledge (switch demo role to GP)';
        s.recordAudit({ action: 'communication.acknowledge', patientId: c.patientId, objectRef: id, outcome: 'denied', reason });
        return { ok: false, reason };
      }
      const order: Communication['status'][] = ['draft', 'signed', 'sent', 'delivered', 'acknowledged'];
      if (order.indexOf(status) !== order.indexOf(c.status) + 1) return { ok: false, reason: `Cannot move from ${c.status} to ${status}` };
      set((st) => ({
        communications: st.communications.map((x) => (x.id === id ? { ...x, status, history: [...x.history, { at: now(), status, by: st.userId }] } : x)),
        timeline: status === 'sent' || status === 'acknowledged' ? [event(c.patientId, 'letter', `${c.subject}: ${status}`, [], status), ...st.timeline] : st.timeline,
      }));
      s.recordAudit({ action: `communication.${status}`, patientId: c.patientId, objectRef: id });
      return { ok: true };
    },
  };
}

function mockItems(test: string, kind: string, latest?: DiagnosticReport) {
  if (test === 'D10') {
    const k = kind === 'amended' ? 4.9 : 4.7;
    return [
      { code: 'lab.potassium', label: 'Potassium', value: k, unit: 'mmol/L', range: 'per lab' },
      { code: 'lab.egfr', label: 'eGFR', value: kind === 'preliminary' ? null : 52, unit: 'mL/min/1.73m2', range: 'per lab' },
      { code: 'lab.creatinine', label: 'Creatinine', value: kind === 'preliminary' ? null : 118, unit: 'umol/L', range: 'per lab' },
    ];
  }
  if (test === 'D02') return [{ code: 'echo.ef', label: 'LVEF (biplane)', value: kind === 'amended' ? 36 : 35, unit: '%' }];
  if (test === 'D01') return [{ code: 'ecg.rate', label: 'Ventricular rate', value: 82, unit: '/min' }];
  return latest?.items ?? [{ code: 'note', label: 'Result', value: null, unit: '' }];
}
