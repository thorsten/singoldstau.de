import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { forecast, mockApi, trainTypes } from '../test/api';
import { accuracyText, MethodologyPage } from './MethodologyPage';

describe('accuracyText', () => {
  it('gives no number without enough reports', () => {
    expect(accuracyText(null)).toBe('Die Zahl dazu wird geladen.');
    expect(accuracyText(null, true)).toBe('Die Zahl dazu ist gerade nicht zu haben.');
    expect(accuracyText({ reports: 0, medianError: null })).toContain('Bisher sind es 0, ab fünf');
    expect(accuracyText({ reports: 1, medianError: null })).toContain('Bisher ist es eine, ab fünf');
  });

  it('names the median error and how many reports it rests on', () => {
    expect(accuracyText({ reports: 42, medianError: 35 })).toBe(
      'Bei den letzten 42 Meldungen lag die Prognose im Mittel (Median) 35 Sekunden neben dem gemeldeten Zeitpunkt.',
    );
    expect(accuracyText({ reports: 5, medianError: 1 })).toContain('eine Sekunde neben');
  });
});

describe('MethodologyPage', () => {
  it('shows the accuracy from the API', async () => {
    mockApi({ get: forecast({ accuracy: { reports: 12, medianError: 48 } }) });
    render(<MethodologyPage />);
    expect(await screen.findByText(/Bei den letzten 12 Meldungen .* 48 Sekunden neben/)).toBeInTheDocument();
  });

  it('compares the train types', async () => {
    mockApi({
      types: trainTypes({
        types: [{ type: 'BRB', direction: 'augsburg', close: { reports: 8, median: -250 }, open: { reports: 8, median: -50 } }],
      }),
    });
    render(<MethodologyPage />);
    expect(await screen.findByText('4:10 vor der Abfahrt, aus 8 Meldungen')).toBeInTheDocument();
  });

  it('says so when the number does not arrive', async () => {
    mockApi({ get: 500, types: 500 });
    render(<MethodologyPage />);
    expect(await screen.findByText(/Die Zahl dazu ist gerade nicht zu haben\./)).toBeInTheDocument();
    expect(await screen.findByText('Die Zahlen dazu sind gerade nicht zu haben.')).toBeInTheDocument();
  });
});
