import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { trainTypes } from '../test/api';
import { offsetText, summaryText, TrainTypeTable } from './TrainTypeTable';

describe('offsetText', () => {
  it('names minutes and seconds before or after the departure', () => {
    expect(offsetText(-270)).toBe('4:30 vor der Abfahrt');
    expect(offsetText(30)).toBe('0:30 nach der Abfahrt');
    expect(offsetText(-605)).toBe('10:05 vor der Abfahrt');
    expect(offsetText(0)).toBe('bei der Abfahrt');
  });
});

describe('summaryText', () => {
  it('gives the median only with enough reports', () => {
    expect(summaryText({ reports: 0, median: null })).toBe('keine Meldungen');
    expect(summaryText({ reports: 3, median: null })).toBe('zu wenige (3)');
    expect(summaryText({ reports: 12, median: -240 })).toBe('4:00 vor der Abfahrt, aus 12 Meldungen');
  });
});

describe('TrainTypeTable', () => {
  it('waits for the data and says when it does not come', () => {
    const { rerender } = render(<TrainTypeTable trainTypes={null} failed={false} />);
    expect(screen.getByText('Die Zahlen dazu werden geladen.')).toBeInTheDocument();
    rerender(<TrainTypeTable trainTypes={null} failed />);
    expect(screen.getByText('Die Zahlen dazu sind gerade nicht zu haben.')).toBeInTheDocument();
  });

  it('shows the model alone while no train type has reports', () => {
    render(<TrainTypeTable trainTypes={trainTypes()} failed={false} />);
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(within(rows[1]!).getByRole('rowheader')).toHaveTextContent('Nach Augsburg');
    expect(rows[1]).toHaveTextContent('4:30 vor der Abfahrt');
    expect(rows[2]).toHaveTextContent('0:30 nach der Abfahrt');
    expect(screen.getByText(/keine Meldung mit Live-Zeit/)).toBeInTheDocument();
  });

  it('lists each train type under its direction', () => {
    const data = trainTypes({
      types: [
        { type: 'BRB', direction: 'sued', close: { reports: 6, median: -200 }, open: { reports: 2, median: null } },
        { type: 'RE', direction: 'augsburg', close: { reports: 5, median: -300 }, open: { reports: 0, median: null } },
      ],
    });
    render(<TrainTypeTable trainTypes={data} failed={false} />);
    const rows = screen.getAllByRole('row');
    expect(rows.map((row) => row.textContent)).toEqual([
      'RichtungZugGeht zuGeht auf',
      'Nach AugsburgPrognose, alle4:30 vor der Abfahrt1:00 vor der Abfahrt',
      'RE5:00 vor der Abfahrt, aus 5 Meldungenkeine Meldungen',
      'Richtung BuchloePrognose, alle3:30 vor der Abfahrt0:30 nach der Abfahrt',
      'BRB3:20 vor der Abfahrt, aus 6 Meldungenzu wenige (2)',
    ]);
    expect(screen.queryByText(/keine Meldung mit Live-Zeit/)).not.toBeInTheDocument();
  });
});
