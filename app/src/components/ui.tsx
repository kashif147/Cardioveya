import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, Lock, X } from 'lucide-react';
import type { Observation } from '../domain/types';
import { daysSince, fmtDate } from '../domain/format';

/* ---------- Status chip: text + colour, icon on warn/danger ---------- */
const TONE: Record<string, string> = {
  draft: 'neutral', review: 'warn', 'in review': 'warn', signed: 'ok', active: 'accent', superseded: 'neutral', held: 'warn', stopped: 'neutral',
  preliminary: 'warn', final: 'ok', amended: 'warn', overdue: 'danger', stale: 'warn', unknown: 'warn', pending: 'warn',
  open: 'neutral', assigned: 'neutral', acknowledged: 'accent', completed: 'ok', deferred: 'warn', escalated: 'danger',
  received: 'neutral', triage: 'warn', accepted: 'ok', declined: 'neutral', booked: 'accent', urgent: 'danger', soon: 'warn', routine: 'neutral',
};
export function StatusChip({ status, label }: { status: string; label?: string }) {
  const tone = TONE[status.toLowerCase()] ?? 'neutral';
  return (
    <span className={`chip chip-${tone}`}>
      {(tone === 'warn' || tone === 'danger') && <AlertTriangle size={12} aria-hidden />}
      {label ?? status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

/* ---------- ValueCell: value + unit + date + source, explicit unknown ---------- */
const UNIT_DISPLAY: Record<string, string> = { 'mm[Hg]': 'mmHg', 'mL/min/1.73m2': 'mL/min/1.73m²', a: 'years' };
export const unitLabel = (u: string) => UNIT_DISPLAY[u] ?? u;
const SOURCE_LABEL: Record<string, string> = { manual: 'clinic', 'mock-lis': 'LIS', 'mock-pacs': 'echo', 'home-device': 'home device', 'mock-device': 'device', 'mock-ecg': 'ECG system', 'mock-pas': 'PAS', 'mock-oncology': 'oncology system', import: 'import', 'patient-portal': 'portal' };
export const sourceLabel = (s: string) => SOURCE_LABEL[s] ?? s;

export function ValueCell({ obs, staleDays }: { obs: Observation | undefined; staleDays?: number }) {
  if (!obs) return <span className="chip chip-warn"><AlertTriangle size={12} aria-hidden /> Not recorded</span>;
  if (obs.value === null) {
    return (
      <span>
        <span className="chip chip-warn"><AlertTriangle size={12} aria-hidden /> Unknown</span>{' '}
        <span className="small muted">{obs.status === 'preliminary' ? `ordered ${fmtDate(obs.clinicalTime)} · pending` : obs.nonValue}</span>
      </span>
    );
  }
  const age = daysSince(obs.clinicalTime);
  const stale = staleDays !== undefined && age > staleDays;
  return (
    <span>
      <b>{obs.value}</b> {unitLabel(obs.unit)}
      {obs.status !== 'final' && <> <StatusChip status={obs.status} /></>}
      {stale && <> <StatusChip status="stale" label={`${age} d old`} /></>}
    </span>
  );
}

/* ---------- Empty / denied states ---------- */
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty" role="status">
      <b>{title}</b>
      {children && <div className="small">{children}</div>}
    </div>
  );
}
export function DeniedState({ reason }: { reason: string }) {
  return (
    <div className="empty" role="alert">
      <Lock aria-hidden />
      <b>Permission denied</b>
      <div className="small">{reason}</div>
      <div className="small">Switch demo role from the top bar to continue. This attempt has been audited.</div>
    </div>
  );
}

/* ---------- Overlays (Drawer, Modal) with focus management ---------- */
function useOverlay(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>('input, select, textarea, button:not([data-close]), [href]');
    (first ?? el)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && el) {
        const items = Array.from(el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'));
        if (!items.length) return;
        const [f, l] = [items[0], items[items.length - 1]];
        if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); }
        else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onClose]);
  return ref;
}

export function Drawer({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useOverlay(onClose);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="drawer" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1}>
        <div className="drawer-head"><h2>{title}</h2><button className="btn btn-ghost btn-sm" data-close onClick={onClose} aria-label="Close"><X size={16} /></button></div>
        <div className="drawer-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useOverlay(onClose);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1}>
        <div className="modal-head"><h2>{title}</h2><button className="btn btn-ghost btn-sm" data-close onClick={onClose} aria-label="Close"><X size={16} /></button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Toasts ---------- */
type Toast = { id: number; text: string; error?: boolean };
const ToastCtx = createContext<(text: string, error?: boolean) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, error?: boolean) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, error }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toast-host" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast${t.error ? ' error' : ''}`}>{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ---------- DataTable: sortable, keyboard accessible ---------- */
export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
}
export function DataTable<T>({ rows, columns, rowKey, caption, empty }: { rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string; caption: string; empty?: ReactNode }) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    return [...rows].sort((a, b) => {
      const [x, y] = [col.sortValue!(a), col.sortValue!(b)];
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [rows, columns, sort]);
  if (!rows.length) return <>{empty ?? <EmptyState title="Nothing to show" />}</>;
  return (
    <div className="table-wrap">
      <table className="dt">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th key={c.key} scope="col" aria-sort={active ? (sort!.dir === 1 ? 'ascending' : 'descending') : 'none'}>
                  {c.sortValue ? (
                    <button onClick={() => setSort(active ? { key: c.key, dir: sort!.dir === 1 ? -1 : 1 } : { key: c.key, dir: 1 })}>
                      {c.header} {active ? (sort!.dir === 1 ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : <ArrowUpDown size={11} aria-hidden />}
                    </button>
                  ) : c.header}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={rowKey(r)}>{columns.map((c) => <td key={c.key}>{c.render(r)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
