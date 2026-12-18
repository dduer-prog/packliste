import { openDB, type IDBPDatabase } from 'idb';
import type { Meta } from './domain/types';

export const STORES = ['persons', 'products', 'templates', 'trips', 'received'] as const;
export type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBPDatabase> | undefined;

export function db(): Promise<IDBPDatabase> {
  dbPromise ??= openDB('packliste', 1, {
    upgrade(d) {
      for (const s of STORES) d.createObjectStore(s, { keyPath: 'id' });
      d.createObjectStore('meta');
    },
  });
  return dbPromise;
}

export const getAll = async <T>(store: StoreName): Promise<T[]> => (await db()).getAll(store);
export const get = async <T>(store: StoreName, id: string): Promise<T | undefined> => (await db()).get(store, id);
export const put = async <T>(store: StoreName, value: T): Promise<void> => {
  // $state-Proxys lassen sich nicht klonen: als schlichte Daten speichern
  await (await db()).put(store, JSON.parse(JSON.stringify(value)));
};
export const remove = async (store: StoreName, id: string): Promise<void> => (await db()).delete(store, id);

export async function getMeta(): Promise<Meta> {
  return { formatVersion: 1, ...((await (await db()).get('meta', 'meta')) ?? {}) };
}

export async function setMeta(m: Partial<Meta>): Promise<void> {
  await (await db()).put('meta', { ...(await getMeta()), ...m }, 'meta');
}

/** Leert alle Stores (Tests und Sicherung laden). */
export async function clearAll(): Promise<void> {
  const d = await db();
  const tx = d.transaction([...STORES, 'meta'], 'readwrite');
  await Promise.all([...STORES, 'meta'].map((s) => tx.objectStore(s).clear()));
  await tx.done;
}

export async function requestPersist(): Promise<boolean> {
  return (await navigator.storage?.persist?.()) ?? false;
}
