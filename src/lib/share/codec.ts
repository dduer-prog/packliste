import type { Id, Person, PersonRef, Todo, Trip } from '../domain/types';

export interface SnapshotItem {
  id: Id;
  name: string;
  category: string;
  personId: PersonRef;
  qty: number;
  bag?: string;
  checked: boolean;
}

export interface Snapshot {
  v: 1;
  tripId: Id;
  name: string;
  destination?: string;
  start?: string;
  end?: string;
  days: number;
  persons: { id: Id; name: string }[];
  items: SnapshotItem[];
  todos: Todo[];
  receivedAt?: number;
}

export const LINK_WARN_LENGTH = 8000;

export class ShareLinkError extends Error {
  name = 'ShareLinkError';
  constructor(public reason: 'unvollständig' | 'unbekannte Version') {
    super(reason === 'unvollständig' ? 'Dieser Link ist unvollständig' : 'Dieser Link stammt aus einer anderen Version');
  }
}

export function toSnapshot(trip: Trip, persons: Person[]): Snapshot {
  return {
    v: 1, tripId: trip.id, name: trip.name, destination: trip.destination, start: trip.start, end: trip.end, days: trip.days,
    persons: persons.filter((p) => trip.personIds.includes(p.id)).map(({ id, name }) => ({ id, name })),
    items: trip.positions.map(({ id, name, category, personId, qty, bag, checked }) => ({ id, name, category, personId, qty, bag, checked })),
    todos: trip.todos.map(({ id, text, done }) => ({ id, text, done })),
  };
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const src = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(bytes); c.close(); } });
  const out = src.pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

const toB64url = (b: Uint8Array) =>
  btoa(Array.from(b, (c) => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const fromB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function encodeSnapshot(s: Snapshot): Promise<string> {
  const { receivedAt: _, ...rest } = s;
  return toB64url(await pipe(new TextEncoder().encode(JSON.stringify(rest)), new CompressionStream('deflate-raw')));
}

const isStr = (x: unknown) => typeof x === 'string';

export async function decodeSnapshot(code: string): Promise<Snapshot> {
  let data: Record<string, unknown>;
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(code)) throw 0;
    data = JSON.parse(new TextDecoder().decode(await pipe(fromB64url(code), new DecompressionStream('deflate-raw'))));
  } catch {
    throw new ShareLinkError('unvollständig');
  }
  if (data?.v !== 1) throw new ShareLinkError('unbekannte Version');
  // Inhalt kommt von außen: Form prüfen, bevor die App damit arbeitet
  const ok =
    isStr(data.tripId) && isStr(data.name) && typeof data.days === 'number' &&
    Array.isArray(data.persons) && Array.isArray(data.todos) && Array.isArray(data.items) &&
    (data.items as SnapshotItem[]).every((i) => isStr(i?.id) && isStr(i.name) && isStr(i.category) && typeof i.qty === 'number' && typeof i.checked === 'boolean') &&
    (data.todos as Todo[]).every((t) => isStr(t?.id) && isStr(t.text) && typeof t.done === 'boolean');
  if (!ok) throw new ShareLinkError('unvollständig');
  return data as unknown as Snapshot;
}

export const shareUrl = (code: string): string => `${location.origin}/packliste/#l=${code}`;
