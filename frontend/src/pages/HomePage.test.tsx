import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forecast, mockApi, NOW } from '../test/api';
import { HomePage } from './HomePage';

const word = () => screen.getByRole('heading', { level: 1 }).textContent;

async function open() {
  render(<HomePage />);
  await act(() => vi.advanceTimersByTimeAsync(0));
}

describe('HomePage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW * 1000 });
  });

  it('shows state, hour and list', async () => {
    mockApi();
    await open();
    expect(word()).toBe('Oben');
    expect(document.documentElement.dataset['gate']).toBe('up');
    expect(screen.getByText(/4-mal unten, zusammen rund 13 Minuten\. Das ist eine Tiefkühlpizza/)).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Schließungen' }).children).toHaveLength(4);
    expect(screen.getByText('RE nach Augsburg (+2)')).toBeInTheDocument();
    expect(screen.getByText('RE nach Memmingen, RE nach Bad Wörishofen')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /13:26 bis 13:30/ })).toBeInTheDocument();
  });

  it('lists times with frequent reports without a train, but only within the hour', async () => {
    mockApi({
      get: forecast({
        unknown: [
          { from: NOW + 2646, to: NOW + 3546, days: 4, of: 28 },
          { from: NOW + 4446, to: NOW + 5346, days: 3, of: 28 },
        ],
      }),
    });
    await open();
    const list = screen.getByRole('list', { name: 'Mögliche Schließungen ohne bekannten Zug' });
    expect(list.children).toHaveLength(1);
    expect(list).toHaveTextContent('14:00 – 14:15');
    expect(list).toHaveTextContent('an 4 der letzten 28 Tage ohne Zug auf der Tafel gemeldet');
    expect(word()).toBe('Oben');
  });

  it('shows no such list without such times', async () => {
    mockApi();
    await open();
    expect(screen.queryByText('Vielleicht außerdem')).not.toBeInTheDocument();
  });

  it('follows the clock and loads again every minute', async () => {
    const fetchMock = mockApi();
    await open();
    await act(() => vi.advanceTimersByTimeAsync(11 * 60_000));
    expect(word()).toBe('Unten');
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(11);
  });

  it('uses the clock of the server when the device is wrong', async () => {
    mockApi({ get: forecast({ now: NOW + 540, fetchedAt: NOW + 540 }) });
    await open();
    // 13:24:54 instead of 13:15:54
    expect(screen.getByText(/noch 2 Minuten, bis gegen 13:26/)).toBeInTheDocument();
  });

  it('does not take the time of an old answer from the service worker for the clock of the server', async () => {
    // Weak signal: the request fails, public/sw.js answers with what it stored four minutes ago
    const stored = JSON.stringify(forecast({ now: NOW - 240, fetchedAt: NOW - 240 }));
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(stored, { headers: { 'X-SingoldStau-Cached': '1' } }))));
    await open();
    // 13:15:54 on the device, not 13:11:54
    expect(screen.getByText(/noch 11 Minuten, bis gegen 13:26/)).toBeInTheDocument();
  });

  it('answers when you will be there and remembers the choice', async () => {
    mockApi();
    await open();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '12' } });
    expect(screen.getByText(/Gegen 13:27 ist sie voraussichtlich unten.*Taubentalstraße/)).toBeInTheDocument();
    expect(window.localStorage.getItem('singoldstau-minuten')).toBe('12');
  });

  it('says at the bar that the line is you, not now', async () => {
    mockApi();
    await open();
    expect(screen.getByText('du in 5 min')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '0' } });
    expect(screen.getByText('du, jetzt')).toBeInTheDocument();
  });

  it('sends a report, believes it and pauses the buttons', async () => {
    const fetchMock = mockApi({ post: { at: NOW, matched: false } });
    await open();
    const button = screen.getByRole('button', { name: 'Geht gerade zu' });
    fireEvent.click(button);
    await act(() => vi.advanceTimersByTimeAsync(0));

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(post?.[0]).toBe('/api/reports');
    expect(post?.[1]?.body).toBe('{"edge":"close"}');
    expect(word()).toBe('Unten');
    expect(screen.getByText('Um 13:15 gemeldet: geht zu.')).toBeInTheDocument();
    expect(screen.getByText(/kannte ich noch gar nicht/)).toBeInTheDocument();
    expect(button).toBeDisabled();
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(button).toBeEnabled();
  });

  it.each([
    [201, 'matched', /nicht umsonst/],
    [429, 'too fast', /Einmal reicht/],
    [500, 'failed', /kam nicht an/],
  ])('answers a report with %i (%s)', async (status, _, text) => {
    mockApi({ post: status === 201 ? { at: NOW, matched: true } : status });
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Geht gerade auf' }));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('shows a single report of someone else only as a note', async () => {
    mockApi({ get: forecast({ reports: [{ edge: 'close', at: NOW - 30 }], measured: 1 }) });
    await open();
    expect(word()).toBe('Oben');
    expect(screen.getByText('Um 13:15 gemeldet: geht zu.')).toBeInTheDocument();
    expect(screen.getByText(/Gelernt aus 1 Meldung\./)).toBeInTheDocument();
  });

  it('warns about older train data and gives up on very old ones', async () => {
    mockApi({ get: forecast({ fetchedAt: NOW - 700 }) });
    await open();
    expect(screen.getByText('Zugdaten von 13:04, neue Verspätungen fehlen.')).toBeInTheDocument();
    mockApi({ get: forecast({ now: NOW + 60, fetchedAt: NOW - 1800 }) });
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(word()).toBe('Keine Ahnung');
    expect(screen.getByText(/von 12:45/)).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });

  it.each([[503], [forecast({ fetchedAt: null, closures: [] })]])('admits when there is no data', async (get) => {
    mockApi({ get });
    await open();
    expect(word()).toBe('Keine Ahnung');
    expect(screen.getByText('Gerade kommen keine Zugdaten an.')).toBeInTheDocument();
  });

  it('keeps the last forecast when a later request fails', async () => {
    mockApi();
    await open();
    mockApi({ get: 500 });
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(word()).toBe('Oben');
  });

  it('celebrates an hour without trains', async () => {
    mockApi({ get: forecast({ closures: [] }) });
    await open();
    expect(screen.getByText(/Ein Feiertag/)).toBeInTheDocument();
    expect(screen.getByText(/gar nicht/)).toBeInTheDocument();
  });
});

it('works without storage', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  mockApi({ get: forecast({ now: Math.floor(Date.now() / 1000), fetchedAt: Math.floor(Date.now() / 1000), closures: [] }) });
  render(<HomePage />);
  const slider = await waitFor(() => screen.getByRole('slider'));
  expect(slider).toHaveValue('5');
  fireEvent.change(slider, { target: { value: '9' } });
  expect(slider).toHaveValue('9');
});
