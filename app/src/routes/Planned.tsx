import { Link, useLocation } from 'react-router';
import { Construction } from 'lucide-react';
import { NAV, PATIENT_SECTIONS } from '../components/nav';

// Explicitly labelled, not a fake screen: says what is coming, when, and where it is traced.
export function Planned() {
  const { pathname } = useLocation();
  const navItem = NAV.flatMap((g) => g.items).find((i) => pathname.startsWith(i.to));
  const section = PATIENT_SECTIONS.find((s) => pathname.endsWith(`/${s.path}`));
  const label = navItem?.label ?? section?.label ?? 'This screen';
  const gate = navItem?.gate ?? section?.gate ?? 5;
  return (
    <div className="page">
      <div className="panel empty" role="status">
        <Construction aria-hidden />
        <h2>{label} is scheduled for Gate {gate}</h2>
        <p className="small" style={{ maxWidth: 560 }}>
          The shared foundation (Gate 4) is in place. This module is built in Gate {gate} {gate === 5 ? '(clinical workflows and end-to-end journeys)' : '(AI, configuration studios, integrations and registries)'}.
          Its requirements, depth tier and acceptance tests are listed in REQUIREMENTS_TRACEABILITY.md.
        </p>
        <Link className="btn" to="/dashboard">Back to dashboard</Link>
      </div>
    </div>
  );
}
