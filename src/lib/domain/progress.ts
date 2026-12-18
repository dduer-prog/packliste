import type { Position } from './types';

/** Fortschritt nach Positionen (eine Zeile = ein Häkchen), nicht nach Stückzahl. */
export function progress(positions: Position[]): { done: number; total: number; pct: number } {
  const total = positions.length;
  const done = positions.filter((p) => p.checked).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

export const isComplete = (positions: Position[]): boolean => positions.length > 0 && positions.every((p) => p.checked);
