import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { vi } from 'vitest';
import type { ForecastResponse, TrainTypesResponse } from '../crossing/types';

/** 23.12.2026, 13:15:54 Uhr: Zeitpunkt der Antwort in e2e/fixtures/forecast.json (README dort) */
export const NOW = 1_798_028_154;

export function forecast(changes: Partial<ForecastResponse> = {}): ForecastResponse {
  const json = readFileSync(join(__dirname, '..', '..', 'e2e', 'fixtures', 'forecast.json'), 'utf8');
  return { ...(JSON.parse(json) as ForecastResponse), ...changes };
}

export function trainTypes(changes: Partial<TrainTypesResponse> = {}): TrainTypesResponse {
  const json = readFileSync(join(__dirname, '..', '..', 'e2e', 'fixtures', 'train-types.json'), 'utf8');
  return { ...(JSON.parse(json) as TrainTypesResponse), ...changes };
}

/** Ersetzt fetch. Eine Zahl statt Daten ist ein HTTP-Status ohne Inhalt. get: /api/forecast, types: /api/train-types */
export function mockApi({
  get = forecast(),
  post = { at: NOW, matched: true },
  types = trainTypes(),
}: { get?: ForecastResponse | number; post?: object | number; types?: TrainTypesResponse | number } = {}) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    const answer = init?.method === 'POST' ? post : url.endsWith('/api/train-types') ? types : get;
    return Promise.resolve(
      typeof answer === 'number' ? new Response('{}', { status: answer }) : new Response(JSON.stringify(answer), { status: 200 }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
