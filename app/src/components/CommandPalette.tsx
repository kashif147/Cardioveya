import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Search, User as UserIcon, ArrowRight } from 'lucide-react';
import { useStore, useCurrentUser } from '../store/store';
import { COUNTRY_PACKS } from '../domain/countryPacks';
import { can } from '../domain/permissions';
import { NAV, visibleFor } from './nav';
import { Modal } from './ui';
import { ageYears, fmtDate } from '../domain/format';

// Ctrl K / "/" command bar: patients (name, DEMO id, country identifier) and screens.
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const patients = useStore((s) => s.patients);
  const country = useStore((s) => s.country);
  const user = useCurrentUser();
  const navigate = useNavigate();
  const ns = COUNTRY_PACKS[country].primaryIdentifier;

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const pts = patients
      .filter((p) => !term || `${p.givenName} ${p.familyName} ${p.demoId} ${p.identifiers.map((i) => i.value).join(' ')}`.toLowerCase().includes(term))
      .map((p) => ({
        id: p.id,
        kind: 'patient' as const,
        label: `${p.familyName.toUpperCase()}, ${p.givenName}`,
        meta: `${p.demoId} · ${ns.label} ${p.identifiers.find((i) => i.namespace === ns.namespace)?.value ?? 'not recorded'} · ${ageYears(p.dob)} y · DOB ${fmtDate(p.dob)}`,
        to: `/patients/${p.id}/overview`,
      }));
    const screens = NAV.flatMap((g) => g.items)
      .filter((i) => visibleFor(user.role, i) && (!term || i.label.toLowerCase().includes(term)))
      .map((i) => ({ id: i.to, kind: 'screen' as const, label: i.label, meta: i.gate ? `Planned in Gate ${i.gate}` : 'Screen', to: i.to }));
    const canSeePatients = can(user.role, 'record.view');
    return [...(canSeePatients ? pts : []), ...screens].slice(0, 12);
  }, [q, patients, ns, user.role]);

  const go = (to: string) => { onClose(); navigate(to); };

  return (
    <Modal title="Search and go" onClose={onClose}>
      <div className="row">
        <Search size={16} aria-hidden />
        <label className="sr-only" htmlFor="cmd-q">Search patients and screens</label>
        <input
          id="cmd-q"
          className="input"
          style={{ flex: 1 }}
          autoFocus
          placeholder={`Patient name, DEMO id or ${ns.label}; or a screen`}
          value={q}
          role="combobox"
          aria-expanded="true"
          aria-controls="cmd-list"
          aria-activedescendant={results[active] ? `cmd-${active}` : undefined}
          onChange={(e) => { setQ(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === 'Enter' && results[active]) go(results[active].to);
          }}
        />
      </div>
      <ul className="palette-list" id="cmd-list" role="listbox" aria-label="Results">
        {results.map((r, i) => (
          <li key={r.kind + r.id}>
            <button id={`cmd-${i}`} role="option" aria-selected={i === active} onClick={() => go(r.to)} tabIndex={-1}>
              {r.kind === 'patient' ? <UserIcon size={16} aria-hidden /> : <ArrowRight size={16} aria-hidden />}
              <span><b>{r.label}</b><br /><span className="small muted">{r.meta}</span></span>
            </button>
          </li>
        ))}
        {!results.length && <li className="empty">No matches. Patients are synthetic DEMO records only.</li>}
      </ul>
    </Modal>
  );
}
