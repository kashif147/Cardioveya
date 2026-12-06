import { createContext, useContext, useEffect, useState } from 'react';
import { NavLink, Outlet, useBlocker, useParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { AlertTriangle } from 'lucide-react';
import { useStore, useCurrentUser } from '../store/store';
import { COUNTRY_PACKS } from '../domain/countryPacks';
import { ageYears, fmtDate, relativeAge } from '../domain/format';
import { can, denialReason } from '../domain/permissions';
import { DeniedState, EmptyState, Modal, StatusChip } from '../components/ui';
import { PATIENT_SECTIONS } from '../components/nav';

/* Unsaved-changes guard (PAT-01): pages register dirty state; leaving the patient context asks first. */
const UnsavedCtx = createContext<(dirty: boolean) => void>(() => {});
export const useUnsaved = () => useContext(UnsavedCtx);

export function PatientBanner({ patientId }: { patientId: string }) {
  const p = useStore((s) => s.patients.find((x) => x.id === patientId))!;
  const country = useStore((s) => s.country);
  const plans = useStore(useShallow((s) => s.plans.filter((x) => x.patientId === patientId && x.status === 'active')));
  const site = useStore((s) => s.sites.find((x) => x.id === p.siteId));
  const feeds = useStore(useShallow((s) => s.feeds.filter((f) => f.patientId === patientId)));
  const ns = COUNTRY_PACKS[country].primaryIdentifier;
  const natId = p.identifiers.find((i) => i.namespace === ns.namespace)?.value;
  return (
    <section className="patient-banner" aria-label="Patient identification">
      <h1>{p.familyName.toUpperCase()}, {p.givenName}</h1>
      <span>{ageYears(p.dob)} y · {p.sex} · DOB {fmtDate(p.dob)}</span>
      <span><b>{p.demoId}</b> · {ns.label} <span className="mono">{natId ?? 'not recorded'}</span></span>
      {p.allergies.map((a, i) =>
        a.kind === 'allergy' ? (
          <span key={i} className="chip chip-danger"><AlertTriangle size={12} aria-hidden /> Allergy: {a.substance} ({a.reaction.toLowerCase()}) · verified {fmtDate(a.verified)}</span>
        ) : a.kind === 'nka' ? (
          <span key={i} className="chip chip-ok">No known allergies · verified {fmtDate(a.verified)}</span>
        ) : (
          <span key={i} className="chip chip-warn"><AlertTriangle size={12} aria-hidden /> Allergies not recorded</span>
        ),
      )}
      {p.interpreter && <span className="chip chip-neutral">Interpreter: {p.language}</span>}
      <span className="small muted">{site?.name}</span>
      {plans.map((pl) => (
        <span key={pl.id} className="chip" style={{ background: `var(--lane-${pl.lane % 6}-weak)`, color: `var(--lane-${pl.lane % 6})` }}>{pl.title} v{pl.templateVersion}</span>
      ))}
      <span className="small muted">
        Sources: PAS {relativeAge(new Date(Date.now() - 2 * 60000).toISOString())}
        {feeds.map((f) => {
          const stale = (Date.now() - new Date(f.lastReceived).getTime()) / 36e5 > f.staleAfterHours;
          return <span key={f.id}> · {f.label} {stale ? <b style={{ color: 'var(--warn-text)' }}>stale {relativeAge(f.lastReceived)}</b> : relativeAge(f.lastReceived)}</span>;
        })}
      </span>
    </section>
  );
}

export function PatientLayout() {
  const { id = '' } = useParams();
  const patient = useStore((s) => s.patients.find((x) => x.id === id));
  const user = useCurrentUser();
  const openPatient = useStore((s) => s.openPatient);
  const [dirty, setDirty] = useState(false);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    if (patient && can(user.role, 'record.view')) openPatient(patient.id);
  }, [patient?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onBefore = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, [dirty]);

  if (!patient) return <div className="page"><EmptyState title="Patient not found">No synthetic record has this id. Use search (Ctrl K).</EmptyState></div>;
  if (!can(user.role, 'record.view')) return <div className="page"><DeniedState reason={denialReason(user.role, 'record.view')!} /></div>;

  return (
    <UnsavedCtx.Provider value={setDirty}>
      <PatientBanner patientId={patient.id} />
      <div className="patient-layout">
        <nav className="patient-nav" aria-label="Patient record">
          {PATIENT_SECTIONS.map((sct) => (
            <NavLink key={sct.path} to={`/patients/${patient.id}/${sct.path}`}>
              <span>{sct.label}</span>
              {sct.gate && <span className="xs muted">G{sct.gate}</span>}
            </NavLink>
          ))}
        </nav>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Outlet />
        </div>
      </div>
      {blocker.state === 'blocked' && (
        <Modal
          title="Unsaved changes"
          onClose={() => blocker.reset()}
          footer={<>
            <button className="btn" onClick={() => blocker.reset()}>Stay and keep editing</button>
            <button className="btn btn-primary" style={{ background: 'var(--danger-text)', borderColor: 'var(--danger-text)' }} onClick={() => { setDirty(false); blocker.proceed(); }}>Discard and leave</button>
          </>}
        >
          <p style={{ margin: 0 }}>
            You have unsaved changes for <b>{patient.givenName} {patient.familyName} ({patient.demoId})</b>. Leaving now discards them. Save a draft first to keep your work.
          </p>
          <StatusChip status="draft" label="Unsaved draft" />
        </Modal>
      )}
    </UnsavedCtx.Provider>
  );
}
