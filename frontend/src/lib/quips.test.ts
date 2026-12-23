import { describe, expect, it } from 'vitest';
import { stateAt } from '../crossing/state';
import { forecast, NOW } from '../test/api';
import { quip, worth } from './quips';

const { closures } = forecast();

describe('quip', () => {
  it('always has a line and does not change it all the time', () => {
    const lines: string[] = [];
    for (let t = NOW; t < NOW + 3600; t += 1) {
      const line = quip(stateAt(closures, t), t);
      expect(line).not.toMatch(/^$|undefined|NaN|null/);
      if (lines.at(-1) !== line) {
        lines.push(line);
      }
    }
    expect(lines.length).toBeLessThanOrEqual(28);
    expect(lines).toContain('Der Zug ist 2 Minuten zu spät. Du jetzt auch.');
  });

  it('knows ghosts, nights, quiet hours and the end of work', () => {
    expect(quip({ state: 'down', closure: null, until: null }, NOW)).toContain('Geisterzug');
    expect(quip(stateAt([], NOW), NOW)).toBe('Sogar die Schranke schläft.');
    const up = (iso: string) => {
      const t = Date.parse(iso) / 1000;
      return quip({ state: 'up', closure: null, until: t + 900 }, t);
    };
    expect(up('2026-12-23T23:30:00Z')).toMatch(/Füchse|ruhig/);
    expect(up('2026-12-23T07:00:00Z')).not.toBe('');
    expect(up('2026-12-23T17:00:00Z')).not.toBe('');
  });

  it('comments on two trains in one closing', () => {
    const [a, b] = closures;
    const double = { ...a!, to: a!.from + 400, trains: [...b!.trains, ...b!.trains] };
    expect(quip({ state: 'down', closure: double, until: double.to }, double.from + 100)).toContain('Mengenrabatt');
  });
});

it.each([
  [3, 'Espresso'],
  [6, 'Ei'],
  [9, 'Spaghetti'],
  [13, 'pizza'],
  [20, 'Mittagsschlaf'],
  [40, 'Serie'],
])('%i minutes are worth something', (minutes, thing) => {
  expect(worth(minutes * 60)).toContain(thing);
});
