import { get, getAll, put } from '../db';
import type { Snapshot } from './codec';

/** Neuer Stand vom PC; Häkchen vom Handy bleiben für gleiche IDs erhalten. */
export function mergeReceived(old: Snapshot | undefined, incoming: Snapshot): Snapshot {
  if (!old) return incoming;
  const checked = new Set(old.items.filter((i) => i.checked).map((i) => i.id));
  const done = new Set(old.todos.filter((t) => t.done).map((t) => t.id));
  return {
    ...incoming,
    items: incoming.items.map((i) => ({ ...i, checked: i.checked || checked.has(i.id) })),
    todos: incoming.todos.map((t) => ({ ...t, done: t.done || done.has(t.id) })),
  };
}

// Empfangene Listen werden unter der Reise-ID gespeichert
type Stored = Snapshot & { id: string };

export async function saveReceived(s: Snapshot): Promise<Snapshot> {
  const old = await get<Stored>('received', s.tripId);
  const merged = { ...mergeReceived(old, s), receivedAt: Date.now() };
  await put<Stored>('received', { ...merged, id: s.tripId });
  return merged;
}

export async function listReceived(): Promise<Snapshot[]> {
  const all = await getAll<Stored>('received');
  return all.sort((a, b) => (b.receivedAt ?? 0) - (a.receivedAt ?? 0));
}

export async function updateReceived(s: Snapshot): Promise<void> {
  await put<Stored>('received', { ...s, id: s.tripId });
}
