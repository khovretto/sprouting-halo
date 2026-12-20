// The second live halo's own look and reaction ("Ru", the chip in the panel's title bar).
//
// It is drawn and simulated with the same settings as everything else, except the ones changed
// for it: those are kept as overrides, { "section.key": value }, in one hidden setting
// (halo2.look, a JSON string), so they are saved and reach the OBS page like any other setting.
// The panel writes them while the Ru chip is on (ui.ts); the viewer swaps them in while it
// updates and draws the second halo (main.ts, withRu).

import { defaults, Params } from './params';

type Values = Record<string, Record<string, unknown>>;
const D = defaults as unknown as Values;

let cachedText: string | null = null;
let cached: Record<string, unknown> = {};
let cachedSections = new Map<string, Record<string, unknown>>();

/** The overrides as stored (parsed once per change). Values of another type than the setting's
 *  own, and settings that no longer exist, are left out. */
function read(p: Params): Record<string, unknown> {
  const text = p.halo2.look;
  if (text === cachedText) return cached;
  cachedText = text;
  cached = {};
  cachedSections = new Map();
  try {
    const o = text ? JSON.parse(text) : {};
    for (const [path, v] of Object.entries(o as Record<string, unknown>)) {
      const [s, k] = path.split('.');
      if (!D[s] || !(k in D[s]) || typeof v !== typeof D[s][k]) continue;
      cached[path] = v;
      let sec = cachedSections.get(s);
      if (!sec) cachedSections.set(s, (sec = {}));
      sec[k] = v;
    }
  } catch {
    /* unreadable: no overrides */
  }
  return cached;
}

/** The second halo's overrides by section: { halo: { tailDeg: 90 }, ... }. */
export function ruSections(p: Params): Map<string, Record<string, unknown>> {
  read(p);
  return cachedSections;
}

export function ruHas(p: Params, path: string): boolean {
  return path in read(p);
}

/** A setting as the second halo has it: its own value, or the shared one. */
export function ruGet(p: Params, path: string): unknown {
  const o = read(p);
  if (path in o) return o[path];
  const [s, k] = path.split('.');
  return (p as unknown as Values)[s]?.[k];
}

const same = (a: unknown, b: unknown) =>
  typeof a === 'string' && typeof b === 'string' ? a.toLowerCase() === b.toLowerCase() : JSON.stringify(a) === JSON.stringify(b);

/** Set a setting for the second halo only. The shared value again = no override. */
export function ruSet(p: Params, path: string, v: unknown) {
  const o = { ...read(p) };
  const [s, k] = path.split('.');
  if (same(v, (p as unknown as Values)[s]?.[k])) delete o[path];
  else o[path] = v;
  p.halo2.look = Object.keys(o).length ? JSON.stringify(o) : '';
}

const GLOW = new Set(['base', 'levelGain', 'onsetGain', 'pitchShine', 'softGlow', 'travel', 'front']);
const LOOK_NOT = new Set(['leafSheen', 'sheenColour', 'leaf3d', 'woodStays', 'themeFrom']);
const GROWTH = new Set(['shed', 'fallDirection', 'secondsToFull']);
const SECTIONS = new Set(['colHalo', 'colLeaf', 'colAccent', 'colBranch', 'palette', 'falling', 'response', 'motion', 'harmony']);

/**
 * Does this setting change how a live halo looks or moves? (The panel outlines these while the Ru
 * chip is on.) The rest shapes the take trees only, or is one value for the whole picture (the
 * bloom, the 3D leaf light), so a second halo cannot have its own.
 */
export function isHaloKey(path: string): boolean {
  const [s, k] = path.split('.');
  if (s === 'halo') return k !== 'ringSpacing';
  if (s === 'look') return !LOOK_NOT.has(k);
  if (s === 'glow') return GLOW.has(k);
  if (s === 'growth') return GROWTH.has(k);
  if (s === 'colours') return k === 'live';
  return SECTIONS.has(s);
}
