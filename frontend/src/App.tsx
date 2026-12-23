import type { ReactElement } from 'react';
import { PageShell } from './components/layout/PageShell';
import { HomePage } from './pages/HomePage';
import { ImprintPage } from './pages/ImprintPage';
import { MethodologyPage } from './pages/MethodologyPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPage } from './pages/PrivacyPage';

interface Route {
  title: string;
  render: () => ReactElement;
}

const ROUTES: Record<string, Route> = {
  '/': { title: 'Singoldstau – Isch se zu?', render: () => <HomePage /> },
  '/methodik': { title: 'Methodik – Singoldstau', render: () => <MethodologyPage /> },
  '/impressum': { title: 'Impressum – Singoldstau', render: () => <ImprintPage /> },
  '/datenschutz': { title: 'Datenschutz – Singoldstau', render: () => <PrivacyPage /> },
};

export function normalizePath(path: string): string {
  const trimmed = path.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function App({ path }: { path: string }) {
  const route = ROUTES[normalizePath(path)] ?? { title: 'Seite nicht gefunden – Singoldstau', render: () => <NotFoundPage /> };
  document.title = route.title;

  return <PageShell>{route.render()}</PageShell>;
}
