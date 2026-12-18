import { beforeEach, describe, expect, test } from 'vitest';
import { clearAll, get, getAll, getMeta, put, remove, setMeta } from '../src/lib/db';
import { sampleProducts, defaultTodos } from '../src/lib/domain/seed';
import { FAMILY, type Product, type Trip } from '../src/lib/domain/types';

const shirt: Product = { id: 'p1', name: 'T-Shirt', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 1 }, childExtra: 0, washLimited: true };
const trip: Trip = {
  id: 't1', name: 'Ostsee', days: 7, personIds: [], bags: [], todos: [], celebrated: false, updatedAt: 0,
  positions: [{ id: 'x', productId: 'p1', name: 'T-Shirt', category: 'Kleidung', personId: FAMILY, qty: 7, suggested: 7, ruleText: '1 pro Tag', checked: false, manual: false, updatedAt: 0 }],
};

beforeEach(clearAll);

describe('db', () => {
  test('put, get, getAll, remove', async () => {
    await put('products', shirt);
    expect(await get<Product>('products', 'p1')).toEqual(shirt);
    expect(await getAll('products')).toHaveLength(1);
    await remove('products', 'p1');
    expect(await get('products', 'p1')).toBeUndefined();
  });

  test('alle Stores vorhanden', async () => {
    for (const s of ['persons', 'products', 'templates', 'trips', 'received'] as const) {
      await put(s, { id: 'a' } as never);
      expect(await getAll(s)).toHaveLength(1);
    }
  });

  test('Meta mit Standardwert', async () => {
    expect(await getMeta()).toEqual({ formatVersion: 1 });
    await setMeta({ lastBackup: 123 });
    expect(await getMeta()).toEqual({ formatVersion: 1, lastBackup: 123 });
  });

  test('alte Reise behält Namen, wenn Produkt umbenannt und gelöscht wird', async () => {
    await put('products', shirt);
    await put('trips', trip);
    await put('products', { ...shirt, name: 'Shirt kurz' });
    await remove('products', 'p1');
    expect((await get<Trip>('trips', 't1'))!.positions[0].name).toBe('T-Shirt');
  });
});

describe('seed', () => {
  test('mindestens 25 Beispiel-Produkte mit gültiger Regel', () => {
    const list = sampleProducts();
    expect(list.length).toBeGreaterThanOrEqual(25);
    for (const p of list) {
      expect(p.name.length).toBeGreaterThan(0);
      if (p.rule.kind === 'perDays') expect(p.rule.everyDays).toBeGreaterThanOrEqual(1);
      else expect(p.rule.count).toBeGreaterThanOrEqual(1);
    }
    expect(new Set(list.map((p) => p.id)).size).toBe(list.length);
  });
  test('Kategorien aus der Spezifikation', () => {
    const cats = new Set(sampleProducts().map((p) => p.category));
    for (const c of ['Kleidung', 'Dokumente', 'Pflege', 'Technik', 'Kind', 'Apotheke']) expect(cats.has(c)).toBe(true);
  });
  test('Standard-To-dos', () => {
    expect(defaultTodos).toEqual(['Pflanzen gießen', 'Herd aus', 'Fenster zu', 'Ausweise prüfen', 'Müll raus', 'Kühlschrank leeren']);
  });
});
