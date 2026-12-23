import { describe, expect, it } from 'vitest';
import { forecast, NOW } from '../test/api';
import { stateAt } from './state';
import { headline, verdict } from './texts';

const { closures } = forecast();
const first = closures[0]!;
const at = (t: number) => headline(stateAt(closures, t), t);

describe('headline', () => {
  it('names the state and the next change', () => {
    expect(at(NOW)).toEqual({ word: 'Oben', sentence: 'Voraussichtlich noch 11 Minuten, bis gegen 13:26.' });
    expect(at(first.from - 10).word).toBe('Geht zu');
    expect(at(first.to - 60)).toEqual({ word: 'Unten', sentence: 'Geht voraussichtlich gegen 13:30 auf, in etwa einer Minute.' });
    expect(at(first.to + 5).word).toBe('Geht auf');
  });

  it('copes without a known train', () => {
    expect(headline({ state: 'down', closure: null, until: null }, NOW).sentence).toContain('Güterzug');
    expect(headline(stateAt([], NOW), NOW).sentence).toContain('kein Zug bekannt');
  });
});

describe('verdict', () => {
  it('says whether you get across', () => {
    expect(verdict(closures, NOW)).toContain('entspannt losfahren');
    expect(verdict(closures, first.from - 10)).toContain('knapp');
    expect(verdict(closures, first.to + 5)).toContain('gerade aufgehen');
  });

  it('names the underpasses only for a longer wait', () => {
    expect(verdict(closures, first.from + 5)).toContain('Taubentalstraße');
    expect(verdict(closures, first.to - 30)).toContain('durchatmen');
  });
});
