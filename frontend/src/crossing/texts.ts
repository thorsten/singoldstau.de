import { clock, inMinutes, minutes } from '../lib/format';
import { stateAt, type GateView } from './state';
import type { Closure } from './types';

/** Großes Wort und Satz im Kopf */
export function headline(view: GateView, t: number): { word: string; sentence: string } {
  const { state, until } = view;
  if (state === 'down') {
    return {
      word: 'Unten',
      sentence:
        until === null
          ? 'Gerade gemeldet. Kein Halt in Schwabmünchen passt dazu, vermutlich ein Güterzug.'
          : `Geht voraussichtlich gegen ${clock(until)} auf, in etwa ${inMinutes(until - t)}.`,
    };
  }
  if (state === 'opening') {
    return { word: 'Geht auf', sentence: 'Müsste jetzt aufgehen.' };
  }
  if (until === null) {
    return { word: 'Oben', sentence: 'In den nächsten Stunden ist kein Zug bekannt.' };
  }
  if (state === 'closing') {
    return { word: 'Geht zu', sentence: `Schließt voraussichtlich gegen ${clock(until)}. Vielleicht ist sie schon unten.` };
  }
  return { word: 'Oben', sentence: `Voraussichtlich noch ${minutes(until - t)}, bis gegen ${clock(until)}.` };
}

const DETOUR = 'Ausweg ohne Schranke: Unterführung Taubentalstraße (bis 3,3 m Höhe) oder Holzheystraße (bis 3,5 m).';

/** Antwort auf „Ich bin in x Minuten da“ */
export function verdict(closures: Closure[], at: number): string {
  const { state, closure, until } = stateAt(closures, at);
  if (state === 'down' && until !== null) {
    const wait = until - at;
    return `Gegen ${clock(at)} ist sie voraussichtlich unten, noch etwa ${minutes(wait)}. ${wait >= 120 ? DETOUR : 'Einmal tief durchatmen.'}`;
  }
  if (state === 'closing' && closure !== null) {
    return `Gegen ${clock(at)} wird’s knapp. Eine Minute früher ist sicherer, sonst wartest du bis etwa ${clock(closure.to)}.`;
  }
  if (state === 'opening') {
    return `Gegen ${clock(at)} müsste sie gerade aufgehen.`;
  }
  return `Gegen ${clock(at)} ist sie voraussichtlich oben. Du kannst ganz entspannt losfahren.`;
}
