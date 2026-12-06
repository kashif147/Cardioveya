import type { RoleId } from './types';

// Demo-only permission matrix (docs/INFORMATION_ARCHITECTURE.md §6).
// Enforced by store actions, not only by the UI.

export type Action =
  | 'referral.triage'
  | 'assessment.sign'
  | 'plan.activate'
  | 'medication.propose'
  | 'medication.sign'
  | 'investigation.order'
  | 'result.acknowledge'
  | 'mdt.sign'
  | 'letter.send'
  | 'record.view'
  | 'content.author'
  | 'content.approve'
  | 'registry.validate'
  | 'integration.retry'
  | 'audit.view'
  | 'task.update'
  | 'procedure.update'
  | 'device.review'
  | 'rehab.update'
  | 'monitoring.review';

const CLINICAL: RoleId[] = [
  'consultant',
  'registrar',
  'hf-nurse',
  'nurse-practitioner',
  'pharmacist',
  'physiologist',
  'sonographer',
  'interventional',
  'cath-nurse',
  'rehab',
];

const MATRIX: Record<Action, RoleId[]> = {
  'referral.triage': ['consultant', 'registrar'],
  'assessment.sign': ['consultant', 'registrar', 'hf-nurse', 'nurse-practitioner', 'pharmacist', 'physiologist', 'interventional', 'cath-nurse', 'rehab'],
  'plan.activate': ['consultant', 'nurse-practitioner', 'interventional', 'rehab'],
  'medication.propose': ['consultant', 'registrar', 'hf-nurse', 'nurse-practitioner', 'pharmacist', 'interventional'],
  'medication.sign': ['consultant', 'nurse-practitioner', 'interventional'],
  'investigation.order': ['consultant', 'registrar', 'nurse-practitioner', 'interventional'],
  'result.acknowledge': ['consultant', 'registrar', 'hf-nurse', 'nurse-practitioner', 'physiologist', 'interventional'],
  'mdt.sign': ['consultant', 'interventional'],
  'letter.send': ['consultant', 'registrar', 'hf-nurse', 'nurse-practitioner', 'pharmacist', 'rehab', 'interventional'],
  'record.view': [...CLINICAL, 'admin', 'gp', 'safety-officer'],
  'content.author': ['informatics', 'safety-officer', 'data-steward'],
  'content.approve': ['safety-officer'],
  'registry.validate': ['data-steward'],
  'integration.retry': ['integration'],
  'audit.view': ['informatics', 'safety-officer', 'data-steward', 'integration', 'consultant', 'service-manager'],
  'task.update': [...CLINICAL, 'admin'],
  'procedure.update': ['consultant', 'registrar', 'interventional', 'cath-nurse', 'nurse-practitioner'],
  'device.review': ['consultant', 'registrar', 'physiologist', 'nurse-practitioner'],
  'rehab.update': ['rehab', 'consultant', 'hf-nurse', 'nurse-practitioner'],
  'monitoring.review': ['consultant', 'registrar', 'hf-nurse', 'nurse-practitioner', 'physiologist'],
};

export const ROLE_LABEL: Record<RoleId, string> = {
  consultant: 'Consultant cardiologist',
  registrar: 'Registrar',
  'hf-nurse': 'HF nurse specialist',
  'nurse-practitioner': 'Nurse practitioner (prescriber)',
  pharmacist: 'Clinical pharmacist',
  physiologist: 'Cardiac physiologist',
  sonographer: 'Sonographer',
  interventional: 'Interventional cardiologist',
  'cath-nurse': 'Cath lab nurse',
  rehab: 'Rehab physiotherapist',
  admin: 'Booking administrator',
  gp: 'GP (shared care)',
  patient: 'Patient',
  'service-manager': 'Service manager',
  informatics: 'Clinical informatics lead',
  'safety-officer': 'Clinical safety officer',
  'data-steward': 'Registry data steward',
  integration: 'Integration analyst',
};

export function can(role: RoleId, action: Action): boolean {
  return MATRIX[action].includes(role);
}

export function denialReason(role: RoleId, action: Action): string | null {
  if (can(role, action)) return null;
  return `${ROLE_LABEL[role]} cannot perform "${action}" in this demo permission set.`;
}
