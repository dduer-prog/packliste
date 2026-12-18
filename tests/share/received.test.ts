import { beforeEach, expect, test } from 'vitest';
import { clearAll } from '../../src/lib/db';
import type { Snapshot } from '../../src/lib/share/codec';
import { listReceived, mergeReceived, saveReceived, updateReceived } from '../../src/lib/share/received';

const base = (items: Snapshot['items']): Snapshot => ({ v: 1, tripId: 't1', name: 'Ostsee', days: 7, persons: [], items, todos: [] });
const item = (id: string, checked: boolean, qty = 1) => ({ id, name: id, category: 'K', personId: 'family', qty, checked });

beforeEach(clearAll);

test('Häkchen bleiben bei gleicher ID, neue kommen dazu, fehlende verschwinden', () => {
  const old = base([item('A', true), item('C', true)]);
  const neu = base([item('A', false, 3), item('B', false)]);
  expect(mergeReceived(old, neu).items).toEqual([item('A', true, 3), item('B', false)]);
});

test('To-do-Häkchen bleiben ebenfalls', () => {
  const old = { ...base([]), todos: [{ id: 'd', text: 'Herd aus', done: true }] };
  const neu = { ...base([]), todos: [{ id: 'd', text: 'Herd aus', done: false }] };
  expect(mergeReceived(old, neu).todos[0].done).toBe(true);
});

test('ohne alte Liste unverändert', () => {
  const neu = base([item('A', false)]);
  expect(mergeReceived(undefined, neu).items).toEqual(neu.items);
});

test('speichern, auflisten, aktualisieren', async () => {
  await saveReceived(base([item('A', false)]));
  const [s] = await listReceived();
  expect(s.tripId).toBe('t1');
  expect(s.receivedAt).toBeTypeOf('number');
  await updateReceived({ ...s, items: [item('A', true)] });
  expect((await listReceived())[0].items[0].checked).toBe(true);
});

test('erneut empfangen führt zusammen', async () => {
  await saveReceived(base([item('A', true)]));
  await saveReceived(base([item('A', false, 5)]));
  const list = await listReceived();
  expect(list).toHaveLength(1);
  expect(list[0].items[0]).toEqual(item('A', true, 5));
});
