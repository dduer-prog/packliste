import { beforeEach, describe, expect, test } from 'vitest';
import { backupOverdue, exportBackup, importBackup } from '../src/lib/backup';
import { clearAll, getAll, getMeta, put } from '../src/lib/db';

const DAY = 86_400_000;

beforeEach(clearAll);

describe('Sicherung', () => {
  test('Export und Import stellen alles wieder her', async () => {
    await put('persons', { id: 'mama', name: 'Mama', isChild: false });
    await put('products', { id: 'p1', name: 'T-Shirt' } as never);
    await put('templates', { id: 'v1', name: 'Strand', productIds: ['p1'], todos: [] });
    await put('trips', { id: 't1', name: 'Ostsee' } as never);
    const blob = await exportBackup();
    expect((await getMeta()).lastBackup).toBeTypeOf('number');

    await clearAll();
    expect(await importBackup(blob)).toEqual({ ok: true });
    expect(await getAll('persons')).toHaveLength(1);
    expect(await getAll('products')).toHaveLength(1);
    expect(await getAll('templates')).toHaveLength(1);
    expect(await getAll('trips')).toHaveLength(1);
  });

  test('Import ersetzt vorhandene Daten', async () => {
    await put('trips', { id: 'alt', name: 'Alt' } as never);
    const blob = new Blob([JSON.stringify({ app: 'packliste', formatVersion: 1, exportedAt: 1, persons: [], products: [], templates: [], trips: [{ id: 'neu', name: 'Neu' }] })]);
    expect(await importBackup(blob)).toEqual({ ok: true });
    expect((await getAll<{ id: string }>('trips')).map((t) => t.id)).toEqual(['neu']);
  });

  test('fremde Datei: Abbruch, Daten bleiben', async () => {
    await put('trips', { id: 't1', name: 'Ostsee' } as never);
    const r = await importBackup(new Blob(['{"foo":1}']));
    expect(r.ok).toBe(false);
    expect(await getAll('trips')).toHaveLength(1);
  });

  test('kaputte Datei: Abbruch, Daten bleiben', async () => {
    await put('trips', { id: 't1', name: 'Ostsee' } as never);
    const r = await importBackup(new Blob(['kaputt']));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason.length).toBeGreaterThan(0);
    expect(await getAll('trips')).toHaveLength(1);
  });

  test('Eintrag ohne id: Abbruch, Daten bleiben', async () => {
    await put('trips', { id: 't1', name: 'Ostsee' } as never);
    const blob = new Blob([JSON.stringify({ app: 'packliste', formatVersion: 1, persons: [], products: [{ name: 'ohne id' }], templates: [], trips: [] })]);
    expect((await importBackup(blob)).ok).toBe(false);
    expect(await getAll('trips')).toHaveLength(1);
  });
});

describe('backupOverdue', () => {
  const now = 100 * DAY;
  test('nie gesichert', () => expect(backupOverdue({ formatVersion: 1 }, now)).toBe(true));
  test('31 Tage alt', () => expect(backupOverdue({ formatVersion: 1, lastBackup: now - 31 * DAY }, now)).toBe(true));
  test('29 Tage alt', () => expect(backupOverdue({ formatVersion: 1, lastBackup: now - 29 * DAY }, now)).toBe(false));
});
