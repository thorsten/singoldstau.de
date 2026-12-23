import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App, normalizePath } from './App';
import { mockApi } from './test/api';

describe('App', () => {
  beforeEach(() => {
    mockApi();
  });

  it('starts with a waiting barrier', () => {
    render(<App path="/" />);
    expect(document.title).toBe('Singoldstau – Isch se zu?');
    expect(screen.getByRole('heading', { level: 1, name: 'Moment' })).toBeInTheDocument();
  });

  it.each([
    ['/impressum', 'Impressum – Singoldstau', 'Impressum'],
    ['/methodik', 'Methodik – Singoldstau', 'Methodik'],
    ['/datenschutz/', 'Datenschutz – Singoldstau', 'Datenschutz'],
    ['/gibt-es-nicht', 'Seite nicht gefunden – Singoldstau', 'Seite nicht gefunden'],
  ])('renders %s', (path, title, heading) => {
    render(<App path={path} />);
    expect(document.title).toBe(title);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it('shows source, disclaimer and legal links in the footer', () => {
    render(<App path="/impressum" />);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent('DB InfraGO AG, OpenBoards');
    expect(footer).toHaveTextContent('kein Angebot der Bahn, der BRB oder der Stadt');
    expect(screen.getByRole('link', { name: 'Datenschutz' })).toHaveAttribute('href', '/datenschutz');
  });

  it('normalizes trailing slashes', () => {
    expect(normalizePath('')).toBe('/');
    expect(normalizePath('/impressum//')).toBe('/impressum');
  });
});
