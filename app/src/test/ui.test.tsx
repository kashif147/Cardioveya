import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Navigate, RouterProvider } from 'react-router';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { AppShell } from '../components/AppShell';
import { ToastProvider } from '../components/ui';
import { PatientLayout } from '../routes/PatientLayout';
import { PatientOverview } from '../routes/PatientOverview';
import { Assessment } from '../routes/Assessment';
import { Worklists } from '../routes/Worklists';
import { Planned } from '../routes/Planned';
import { AuditLog, Dashboard } from '../routes/pages';
import { useStore } from '../store/store';

function renderAt(path: string) {
  const router = createMemoryRouter(
    [{ path: '/', element: <AppShell />, children: [
      { index: true, element: <Navigate to="/dashboard" /> },
      { path: 'dashboard', element: <Dashboard /> },
      { path: 'worklists', element: <Worklists /> },
      { path: 'audit', element: <AuditLog /> },
      { path: 'patients/:id', element: <PatientLayout />, children: [
        { path: 'overview', element: <PatientOverview /> },
        { path: 'assessment', element: <Assessment /> },
        { path: '*', element: <Planned /> },
      ] },
      { path: '*', element: <Planned /> },
    ] }],
    { initialEntries: [path] },
  );
  render(<ToastProvider><RouterProvider router={router} /></ToastProvider>);
  return router;
}

describe('UI foundation', () => {
  beforeEach(() => useStore.getState().resetDemo());

  it('always shows the synthetic banner and the patient banner with identifiers and allergy', async () => {
    renderAt('/patients/p1/overview');
    expect(screen.getByText(/SYNTHETIC PROTOTYPE · NOT FOR CLINICAL USE/)).toBeInTheDocument();
    const banner = await screen.findByRole('region', { name: 'Patient identification' });
    expect(within(banner).getByText('MORGAN, Alex')).toBeInTheDocument();
    expect(within(banner).getByText('DEMO-NHI-001')).toBeInTheDocument();
    expect(within(banner).getByText(/Allergy: Penicillin/)).toBeInTheDocument();
  });

  it('shows two concurrent pathway lanes and the pending eGFR as Unknown', async () => {
    renderAt('/patients/p1/overview');
    const lanes = await screen.findByRole('region', { name: 'Care pathways' });
    expect(within(lanes).getByText('Heart failure · v1.0')).toBeInTheDocument();
    expect(within(lanes).getByText('Atrial fibrillation · v2.1')).toBeInTheDocument();
    const obs = screen.getByRole('region', { name: 'Latest observations and results' });
    expect(within(obs).getAllByText('Unknown').length).toBeGreaterThan(0);
  });

  it('country switch changes the identifier label shown in the banner', async () => {
    renderAt('/patients/p1/overview');
    await userEvent.selectOptions(screen.getByLabelText('Country pack'), 'UK');
    const banner = screen.getByRole('region', { name: 'Patient identification' });
    expect(within(banner).getByText(/NHS number/)).toBeInTheDocument();
    expect(within(banner).getByText('DEMO-NHS-001')).toBeInTheDocument();
  });

  it('disables signing with a stated reason for a role without permission', async () => {
    useStore.getState().switchUser('u-brown');
    renderAt('/patients/p1/assessment');
    expect(await screen.findByRole('button', { name: 'Sign (simulated)' })).toBeDisabled();
    expect(screen.getByText(/Booking administrator cannot perform/)).toBeInTheDocument();
  });

  it('blocks leaving a patient with unsaved changes until the user confirms', async () => {
    const router = renderAt('/patients/p1/assessment');
    await userEvent.type(await screen.findByRole('textbox', { name: /^Systolic BP/ }), '120');
    await router.navigate('/dashboard');
    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stay and keep editing' }));
    expect(router.state.location.pathname).toBe('/patients/p1/assessment');
    expect(screen.getByRole('textbox', { name: /^Systolic BP/ })).toHaveValue('120');
  });

  it('shows validation errors when signing an incomplete form', async () => {
    renderAt('/patients/p1/assessment');
    await userEvent.click(await screen.findByRole('button', { name: 'Sign (simulated)' }));
    expect(screen.getAllByRole('alert').some((a) => /need attention/.test(a.textContent ?? ''))).toBe(true);
    expect(screen.getByText(/Heart rate is required/)).toBeInTheDocument();
  });

  it('defers a task from the worklist only with a reason', async () => {
    renderAt('/worklists?scope=all');
    const row = (await screen.findByText('Review potassium and renal labs')).closest('tr')!;
    await userEvent.click(within(row).getByRole('button', { name: 'Defer' }));
    const dlg = screen.getByRole('dialog', { name: 'Defer task' });
    await userEvent.click(within(dlg).getByRole('button', { name: 'Defer' }));
    expect(within(dlg).getByRole('alert')).toHaveTextContent('A reason is required');
    await userEvent.type(within(dlg).getByLabelText(/Reason/), 'Awaiting lab');
    await userEvent.click(within(dlg).getByRole('button', { name: 'Defer' }));
    expect(useStore.getState().tasks.find((t) => t.id === 't2')!.status).toBe('deferred');
  });

  it('labels not-yet-built modules instead of showing a fake screen', async () => {
    renderAt('/registries');
    expect(await screen.findByText(/is scheduled for Gate 6/)).toBeInTheDocument();
  });
});

describe('no production endpoints (BRF 8)', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  it('source makes no network calls', () => {
    const files = walk(join(__dirname, '..')).filter((f) => /\.(ts|tsx)$/.test(f) && !f.includes('/test/'));
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|axios/);
    }
  });
});
