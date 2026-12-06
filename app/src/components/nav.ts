import type { RoleId } from '../domain/types';
import {
  Activity, BarChart3, BookOpen, Boxes, CalendarDays, ClipboardList, Cpu, FileText, FlaskConical, Globe2, HeartPulse, Home, Inbox,
  LayoutGrid, Link2, ListChecks, Mail, Network, ScrollText, Settings2, ShieldCheck, Sparkles, Stethoscope, Users, Waves,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** gate in which this route becomes functional; undefined = available now */
  gate?: 5 | 6;
  roles?: RoleId[]; // undefined = all staff roles
}
export interface NavGroup { label: string; items: NavItem[] }

const CLIN: RoleId[] = ['consultant', 'registrar', 'hf-nurse', 'nurse-practitioner', 'pharmacist', 'physiologist', 'sonographer', 'interventional', 'cath-nurse', 'rehab'];
const CONFIG: RoleId[] = ['informatics', 'safety-officer', 'data-steward', 'integration'];

export const NAV: NavGroup[] = [
  { label: 'My work', items: [
    { label: 'Home', to: '/dashboard', icon: Home },
    { label: 'Worklists', to: '/worklists', icon: ListChecks },
    { label: 'Referrals', to: '/referrals', icon: Inbox, roles: [...CLIN, 'admin'] },
    { label: 'Results inbox', to: '/results', icon: FlaskConical, roles: CLIN },
    { label: 'Schedule', to: '/schedule', icon: CalendarDays, gate: 5, roles: [...CLIN, 'admin'] },
    { label: 'Correspondence', to: '/correspondence', icon: Mail, roles: [...CLIN, 'gp'] },
    { label: 'AI review inbox', to: '/ai-inbox', icon: Sparkles, gate: 6, roles: [...CLIN, 'data-steward'] },
  ] },
  { label: 'Patients', items: [{ label: 'Patients', to: '/patients', icon: Users, roles: [...CLIN, 'admin', 'gp', 'safety-officer'] }] },
  { label: 'Services', items: [
    { label: 'Heart failure', to: '/services/hf', icon: HeartPulse, gate: 5, roles: CLIN },
    { label: 'Rhythm & AF', to: '/services/af', icon: Activity, gate: 5, roles: CLIN },
    { label: 'Cath lab & procedures', to: '/procedures', icon: Stethoscope, gate: 5, roles: CLIN },
    { label: 'Devices', to: '/services/devices', icon: Cpu, gate: 5, roles: CLIN },
    { label: 'Structural & valve', to: '/services/structural', icon: Boxes, gate: 5, roles: CLIN },
    { label: 'Rehabilitation', to: '/services/rehab', icon: Waves, gate: 5, roles: CLIN },
    { label: 'Remote monitoring', to: '/monitoring', icon: Activity, gate: 5, roles: CLIN },
    { label: 'Prevention', to: '/services/prevention', icon: ShieldCheck, gate: 5, roles: [...CLIN, 'gp'] },
    { label: 'Cardio-oncology', to: '/services/cardio-oncology', icon: HeartPulse, gate: 5, roles: CLIN },
    { label: 'MDT meetings', to: '/mdt', icon: Network, gate: 5, roles: CLIN },
  ] },
  { label: 'Quality', items: [
    { label: 'Registries', to: '/registries', icon: ClipboardList, gate: 6, roles: ['data-steward', 'consultant', 'service-manager', 'safety-officer'] },
    { label: 'Reports & analytics', to: '/analytics', icon: BarChart3, gate: 6, roles: ['service-manager', 'consultant', 'safety-officer'] },
  ] },
  { label: 'Configure', items: [
    { label: 'Studios', to: '/studio', icon: Settings2, gate: 6, roles: CONFIG },
    { label: 'Country & terminology', to: '/settings/country', icon: Globe2 },
    { label: 'Integrations', to: '/integrations', icon: Link2, gate: 6, roles: ['integration', 'safety-officer'] },
    { label: 'Audit log', to: '/audit', icon: ScrollText, roles: ['informatics', 'safety-officer', 'data-steward', 'integration', 'consultant', 'service-manager'] },
    { label: 'App launcher', to: '/launcher', icon: LayoutGrid },
    { label: 'Documentation', to: '/about', icon: BookOpen },
  ] },
];

export const PATIENT_SECTIONS: { label: string; path: string; gate?: 5 | 6; icon?: LucideIcon }[] = [
  { label: 'Summary', path: 'overview' },
  { label: 'Timeline', path: 'timeline' },
  { label: 'Problems', path: 'problems' },
  { label: 'Plans', path: 'plans' },
  { label: 'Assessments', path: 'assessment' },
  { label: 'Medications', path: 'medications' },
  { label: 'Titration', path: 'titration' },
  { label: 'Investigations', path: 'investigations' },
  { label: 'Monitoring', path: 'monitoring', gate: 5 },
  { label: 'Correspondence', path: 'discharge', icon: FileText },
  { label: 'Audit', path: 'audit' },
];

export function visibleFor(role: RoleId, item: NavItem) {
  return !item.roles || item.roles.includes(role);
}
