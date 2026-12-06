import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import { AppShell } from './components/AppShell';
import { ToastProvider } from './components/ui';
import { PatientLayout } from './routes/PatientLayout';
import { PatientOverview } from './routes/PatientOverview';
import { PatientTimeline } from './routes/PatientTimeline';
import { Assessment } from './routes/Assessment';
import { Worklists } from './routes/Worklists';
import { Planned } from './routes/Planned';
import { Referrals } from './routes/Referrals';
import { PatientPlans, PatientProblems } from './routes/PatientPlans';
import { PatientMedications, Titration } from './routes/PatientMedications';
import { Correspondence, PatientInvestigations, ResultsInbox } from './routes/Investigations';
import { About, AuditLog, CountrySettings, Dashboard, Launcher, Patients } from './routes/pages';

export const routes = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <Dashboard /> },
      { path: 'launcher', element: <Launcher /> },
      { path: 'worklists', element: <Worklists /> },
      { path: 'patients', element: <Patients /> },
      { path: 'referrals', element: <Referrals /> },
      { path: 'results', element: <ResultsInbox /> },
      { path: 'correspondence', element: <Correspondence /> },
      {
        path: 'patients/:id',
        element: <PatientLayout />,
        children: [
          { index: true, element: <Navigate to="overview" replace /> },
          { path: 'overview', element: <PatientOverview /> },
          { path: 'timeline', element: <PatientTimeline /> },
          { path: 'assessment', element: <Assessment /> },
          { path: 'problems', element: <PatientProblems /> },
          { path: 'plans', element: <PatientPlans /> },
          { path: 'medications', element: <PatientMedications /> },
          { path: 'titration', element: <Titration /> },
          { path: 'investigations', element: <PatientInvestigations /> },
          { path: 'discharge', element: <Correspondence patientScoped /> },
          { path: 'audit', element: <AuditLog patientScoped /> },
          { path: '*', element: <Planned /> },
        ],
      },
      { path: 'audit', element: <AuditLog /> },
      { path: 'settings/country', element: <CountrySettings /> },
      { path: 'about', element: <About /> },
      { path: '*', element: <Planned /> },
    ],
  },
];

const router = createBrowserRouter(routes);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </StrictMode>,
);
