import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { vi } from 'vitest';
import type { ForecastResponse } from '../crossing/types';

/** 23.12.2026, 13:15:54 Uhr: Zeitpunkt der Antwort in e2e/fixtures/forecast.json (README dort) */
export const NOW = 1_798_028_154;

export function forecast(changes: Partial<ForecastResponse> = {}): ForecastResponse {
  const json = readFileSync(join(__dirname, '..', '..', 'e2e', 'fixtures', 'forecast.json'), 'utf8');
  return { ...(JSON.parse(json) as ForecastResponse), ...changes };
}

/** Ersetzt fetch. Eine Zahl statt Daten ist ein HTTP-Status ohne Inhalt. */
export function mockApi({ get = forecast(), post = { at: NOW, matched: true } }: { get?: ForecastResponse | number; post?: object | number } = {}) {
  const fetchMock = vi.fn((_: RequestInfo | URL, init?: RequestInit) => {
    const answer = init?.method === 'POST' ? post : get;
    return Promise.resolve(
      typeof answer === 'number' ? new Response('{}', { status: answer }) : new Response(JSON.stringify(answer), { status: 200 }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
