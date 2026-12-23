import { describe, expect, it } from 'vitest';
import { forecast, NOW } from '../test/api';
import { applyReport, dataAge, downtime, segments, stateAt, upcoming, validReport } from './state';

const { closures } = forecast();
const first = closures[0]!;

describe('stateAt', () => {
  it('goes through all states in order', () => {
    const states = [first.early - 1, first.early, first.from, first.to, first.late].map((t) => stateAt(closures, t).state);
    expect(states).toEqual(['up', 'closing', 'down', 'opening', 'up']);
  });

  it('knows no next change without trains', () => {
    expect(stateAt([], NOW)).toEqual({ state: 'up', closure: null, until: null });
  });
});

describe('segments', () => {
  it('covers the hour without gaps', () => {
    const parts = segments(closures, NOW, NOW + 3600);
    expect(parts[0]?.from).toBe(NOW);
    expect(parts.at(-1)?.to).toBe(NOW + 3600);
    parts.slice(1).forEach((part, index) => expect(part.from).toBe(parts[index]?.to));
    expect(parts.filter(({ kind }) => kind === 'down')).toHaveLength(4);
  });

  it('is one open piece without trains', () => {
    expect(segments([], 0, 60)).toEqual([{ kind: 'up', from: 0, to: 60 }]);
  });
});

describe('downtime', () => {
  it('counts only what lies inside', () => {
    expect(downtime(closures, NOW, first.from + 30)).toBe(30);
    expect(downtime(closures, first.to - 10, first.to + 60)).toBe(10);
    expect(upcoming(closures, NOW, NOW + 3600)).toHaveLength(4);
  });
});

describe('reports', () => {
  const close = { edge: 'close' as const, at: NOW };

  it('counts the own report at once, others only when two agree', () => {
    expect(validReport([], close, NOW)).toEqual({ report: close, hint: null });
    expect(validReport([close], null, NOW)).toEqual({ report: null, hint: close });
    expect(validReport([close, { ...close, at: NOW + 5 }], null, NOW + 6).report).toEqual({ edge: 'close', at: NOW + 5 });
    expect(validReport([close, { edge: 'open', at: NOW + 5 }], null, NOW + 6).report).toBeNull();
  });

  it('forgets reports after four minutes', () => {
    expect(validReport([close, close], close, NOW + 240)).toEqual({ report: null, hint: null });
  });

  it('lets two newer reports of others beat the own one', () => {
    const open = { edge: 'open' as const, at: NOW + 60 };
    expect(validReport([close, open, open], close, NOW + 61).report).toEqual(open);
  });

  it('takes an early closing as the one that was due', () => {
    const view = applyReport(closures, first.from - 100, { edge: 'close', at: first.from - 100 });
    expect(view).toEqual({ state: 'down', closure: first, until: first.to });
  });

  it('knows no end for a train the data does not have', () => {
    expect(applyReport(closures, NOW, close)).toEqual({ state: 'down', closure: null, until: null });
  });

  it('drops a closing report when the closing it was about is over', () => {
    const report = { edge: 'close' as const, at: first.from + 60 };
    expect(applyReport(closures, first.to - 1, report)).toMatchObject({ state: 'down', closure: first });
    // Still fresh for another 80 seconds, but that train is through
    expect(applyReport(closures, first.to + 10, report)).toEqual(stateAt(closures, first.to + 10));
    expect(applyReport(closures, first.late + 10, report).state).toBe('up');
  });

  it('keeps a closing report from after the last closing: that is a train the data does not have', () => {
    const report = { edge: 'close' as const, at: first.to + 5 };
    expect(applyReport(closures, first.to + 10, report)).toEqual({ state: 'down', closure: null, until: null });
  });

  it('opens early, but not because of a report from before the closing', () => {
    const t = first.to - 20;
    expect(applyReport(closures, t, { edge: 'open', at: t })).toMatchObject({ state: 'up', closure: closures[1] });
    expect(applyReport(closures, t, { edge: 'open', at: first.from - 10 }).state).toBe('down');
  });
});

it('measures the age of the data', () => {
  expect(dataAge(forecast(), NOW + 30)).toBe(30);
  expect(dataAge(forecast({ fetchedAt: null }), NOW)).toBe(Infinity);
});
