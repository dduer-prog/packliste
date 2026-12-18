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

const str = (x: unknown): string => {
  if (typeof x !== 'string') throw 0;
  return x;
};
const optStr = (x: unknown): string | undefined => (x === undefined || x === null ? undefined : str(x));
const int = (x: unknown, min: number): number => {
  if (typeof x !== 'number' || !Number.isInteger(x) || x < min || x > 100_000) throw 0;
  return x;
};
const bool = (x: unknown): boolean => {
  if (typeof x !== 'boolean') throw 0;
  return x;
};
const list = <T>(x: unknown, f: (o: Record<string, unknown>) => T): T[] => {
  if (!Array.isArray(x)) throw 0;
  return x.map((o) => {
    if (!o || typeof o !== 'object') throw 0;
    return f(o);
  });
};

export async function decodeSnapshot(code: string): Promise<Snapshot> {
  let data: Record<string, unknown>;
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(code)) throw 0;
    data = JSON.parse(new TextDecoder().decode(await pipe(fromB64url(code), new DecompressionStream('deflate-raw'))));
  } catch {
    throw new ShareLinkError('unvollständig');
  }
  if (data?.v !== 1) throw new ShareLinkError('unbekannte Version');
  // Inhalt kommt von außen: jedes Feld prüfen und nur bekannte Felder übernehmen
  try {
    return {
      v: 1, tripId: str(data.tripId), name: str(data.name), destination: optStr(data.destination),
      start: optStr(data.start), end: optStr(data.end), days: int(data.days, 1),
      persons: list(data.persons, (p) => ({ id: str(p.id), name: str(p.name) })),
      items: list(data.items, (i) => ({
        id: str(i.id), name: str(i.name), category: str(i.category), personId: str(i.personId),
        qty: int(i.qty, 0), bag: optStr(i.bag), checked: bool(i.checked),
      })),
      todos: list(data.todos, (t) => ({ id: str(t.id), text: str(t.text), done: bool(t.done) })),
    };
  } catch {
    throw new ShareLinkError('unvollständig');
  }
}

export const shareUrl = (code: string): string => `${location.origin}/packliste/#l=${code}`;
