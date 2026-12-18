import { expect, test } from 'vitest';
import { isComplete, progress } from '../../src/lib/domain/progress';
import { FAMILY, type Position } from '../../src/lib/domain/types';

const pos = (checked: boolean): Position => ({
  id: crypto.randomUUID(), name: 'X', category: 'K', personId: FAMILY, qty: 1, suggested: 1,
  ruleText: '', checked, manual: false, updatedAt: 0,
});

test('3 von 4', () => expect(progress([pos(true), pos(true), pos(true), pos(false)])).toEqual({ done: 3, total: 4, pct: 75 }));
test('leere Liste', () => expect(progress([])).toEqual({ done: 0, total: 0, pct: 0 }));
test('Prozent gerundet', () => expect(progress([pos(true), pos(false), pos(false)]).pct).toBe(33));
test('leere Liste ist nicht fertig', () => expect(isComplete([])).toBe(false));
test('alle abgehakt ist fertig', () => expect(isComplete([pos(true), pos(true)])).toBe(true));
test('eine offen ist nicht fertig', () => expect(isComplete([pos(true), pos(false)])).toBe(false));
test('zählt Positionen, nicht Stückzahlen', () => {
  const big = { ...pos(true), qty: 7 };
  expect(progress([big, { ...pos(false), qty: 3 }])).toEqual({ done: 1, total: 2, pct: 50 });
});
