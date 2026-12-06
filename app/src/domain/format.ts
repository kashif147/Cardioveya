import { TZDate } from '@date-fns/tz';
import { differenceInCalendarDays, differenceInYears, format } from 'date-fns';

// DD MMM YYYY everywhere (G05); time zone from the active site; storage is UTC ISO.

export function fmtDate(iso: string | undefined, tz = 'Pacific/Auckland'): string {
  if (!iso) return 'Unknown';
  return format(new TZDate(iso, tz), 'dd MMM yyyy');
}

export function fmtDateTime(iso: string | undefined, tz = 'Pacific/Auckland'): string {
  if (!iso) return 'Unknown';
  return format(new TZDate(iso, tz), 'dd MMM yyyy HH:mm');
}

export function fmtShort(iso: string, tz = 'Pacific/Auckland'): string {
  return format(new TZDate(iso, tz), 'dd MMM');
}

export function ageYears(dob: string, now = new Date()): number {
  return differenceInYears(now, new Date(dob));
}

export function daysSince(iso: string, now = new Date()): number {
  return differenceInCalendarDays(now, new Date(iso));
}

export function relativeAge(iso: string, now = new Date()): string {
  const mins = Math.round((now.getTime() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 0)} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}
