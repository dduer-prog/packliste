import { describe, expect, test } from 'vitest';
import { decodeSnapshot, encodeSnapshot, LINK_WARN_LENGTH, ShareLinkError, shareUrl, toSnapshot, type Snapshot } from '../../src/lib/share/codec';
import { FAMILY, type Trip } from '../../src/lib/domain/types';

const snap = (n = 3): Snapshot => ({
  v: 1, tripId: 't1', name: 'Ostsee', destination: 'Fehmarn', start: '2027-07-12', end: '2027-07-18', days: 7,
  persons: [{ id: 'mama', name: 'Mama' }, { id: 'mia', name: 'Mädchen Mia' }],
  items: Array.from({ length: n }, (_, i) => ({
    id: `i${i}`, name: i === 0 ? 'Kühltasche' : `Position Nummer ${i} mit Namen`, category: ['Kleidung', 'Pflege', 'Technik'][i % 3],
    personId: i % 4 === 0 ? FAMILY : 'mama', qty: (i % 9) + 1, bag: i % 2 ? 'Koffer A' : undefined, checked: i % 5 === 0,
  })),
  todos: [{ id: 'd1', text: 'Pflanzen gießen', done: false }],
});

describe('Kodierung', () => {
  test('Rundlauf mit Umlauten', async () => {
    const s = snap();
    expect(await decodeSnapshot(await encodeSnapshot(s))).toEqual(s);
  });
  test('nur URL-sichere Zeichen', async () => {
    expect(await encodeSnapshot(snap())).toMatch(/^[A-Za-z0-9_-]+$/);
  });
  test('abgeschnittener Code meldet unvollständig', async () => {
    const code = await encodeSnapshot(snap(40));
    await expect(decodeSnapshot(code.slice(0, -10))).rejects.toMatchObject({ name: 'ShareLinkError', reason: 'unvollständig' });
  });
  test('leerer Code meldet unvollständig', async () => {
    await expect(decodeSnapshot('')).rejects.toBeInstanceOf(ShareLinkError);
  });
  test('Unsinn meldet unvollständig', async () => {
    await expect(decodeSnapshot('abc$$')).rejects.toMatchObject({ reason: 'unvollständig' });
  });
  test('andere Version', async () => {
    const code = await encodeSnapshot({ ...snap(), v: 2 } as unknown as Snapshot);
    await expect(decodeSnapshot(code)).rejects.toMatchObject({ reason: 'unbekannte Version' });
  });
  test('falsche Feldtypen werden abgelehnt', async () => {
    const bad = [
      { ...snap(), persons: [{ id: 1, name: 'X' }] },
      { ...snap(), items: [{ ...snap().items[0], personId: 5 }] },
      { ...snap(), items: [{ ...snap().items[0], qty: Infinity }] },
      { ...snap(), items: [{ ...snap().items[0], qty: -1 }] },
      { ...snap(), items: [{ ...snap().items[0], bag: 3 }] },
      { ...snap(), start: 20270712 },
      { ...snap(), days: 0 },
    ];
    for (const b of bad) await expect(decodeSnapshot(await encodeSnapshot(b as unknown as Snapshot))).rejects.toMatchObject({ reason: 'unvollständig' });
  });
  test('unbekannte Felder werden verworfen', async () => {
    const s = { ...snap(1), extra: 'x', items: [{ ...snap(1).items[0], evil: 1 }] };
    const d = await decodeSnapshot(await encodeSnapshot(s as unknown as Snapshot));
    expect(d).not.toHaveProperty('extra');
    expect(d.items[0]).not.toHaveProperty('evil');
  });
  test('200 Positionen bleiben unter der Warngrenze', async () => {
    const url = shareUrl(await encodeSnapshot(snap(200)));
    expect(url.length).toBeLessThan(LINK_WARN_LENGTH);
  });
  test('shareUrl', () => {
    expect(shareUrl('abc')).toBe(`${location.origin}/packliste/#l=abc`);
  });
});

describe('toSnapshot', () => {
  test('übernimmt nur Mitreisende und nötige Felder', () => {
    const trip: Trip = {
      id: 't1', name: 'Ostsee', days: 7, personIds: ['mama'], bags: [], celebrated: false, updatedAt: 0,
      todos: [{ id: 'd1', text: 'Herd aus', done: true }],
      positions: [{ id: 'p', productId: 'x', name: 'T-Shirt', category: 'Kleidung', personId: 'mama', qty: 7, suggested: 7, ruleText: '1 pro Tag', bag: 'Koffer', checked: true, manual: false, updatedAt: 5 }],
    };
    const s = toSnapshot(trip, [{ id: 'mama', name: 'Mama', isChild: false }, { id: 'papa', name: 'Papa', isChild: false }]);
    expect(s).toEqual({
      v: 1, tripId: 't1', name: 'Ostsee', days: 7, destination: undefined, start: undefined, end: undefined,
      persons: [{ id: 'mama', name: 'Mama' }],
      items: [{ id: 'p', name: 'T-Shirt', category: 'Kleidung', personId: 'mama', qty: 7, bag: 'Koffer', checked: true }],
      todos: [{ id: 'd1', text: 'Herd aus', done: true }],
    });
  });
});
