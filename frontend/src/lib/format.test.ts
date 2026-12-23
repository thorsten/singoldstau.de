import { expect, it } from 'vitest';
import { clock, hourOf, inMinutes, minutes, shortStation } from './format';

it('shows times in Schwabmünchen, summer and winter', () => {
  expect(clock(Date.parse('2026-12-23T12:29:00Z') / 1000)).toBe('13:29');
  expect(clock(Date.parse('2026-07-01T05:00:00Z') / 1000)).toBe('07:00');
  expect(hourOf(Date.parse('2026-12-23T23:10:00Z') / 1000)).toBe(0);
});

it('rounds to minutes, but never to none', () => {
  expect(minutes(170)).toBe('3 Minuten');
  expect(minutes(5)).toBe('eine Minute');
  expect(inMinutes(60)).toBe('einer Minute');
});

it('shortens station names', () => {
  expect(shortStation('Augsburg Hbf')).toBe('Augsburg');
  expect(shortStation('Kempten(Allgäu)Hbf')).toBe('Kempten');
});
