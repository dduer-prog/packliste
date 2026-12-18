import { describe, expect, test } from 'vitest';
import { appliesToPerson, buildPositions, recompute, ruleText, suggestQty, syncPersons, tripDays } from '../../src/lib/domain/suggest';
import { FAMILY, type Person, type Product, type Trip } from '../../src/lib/domain/types';

const mama: Person = { id: 'mama', name: 'Mama', isChild: false };
const papa: Person = { id: 'papa', name: 'Papa', isChild: false };
const mia: Person = { id: 'mia', name: 'Mia', isChild: true };
const persons = [mama, papa, mia];

const product = (over: Partial<Product>): Product => ({
  id: over.name ?? 'p', name: 'P', category: 'Kleidung', appliesTo: 'each',
  rule: { kind: 'perDays', everyDays: 1 }, childExtra: 0, washLimited: false, ...over,
});
const tshirt = product({ id: 'tshirt', name: 'T-Shirt', rule: { kind: 'perDays', everyDays: 1 }, childExtra: 2, washLimited: true });
const hose = product({ id: 'hose', name: 'Lange Hose', rule: { kind: 'perDays', everyDays: 3 }, washLimited: true });
const fixed2 = product({ id: 'sonnenbrille', name: 'Sonnenbrille', rule: { kind: 'fixed', count: 2 } });
const kabel = product({ id: 'kabel', name: 'Ladekabel', category: 'Technik', appliesTo: 'family', rule: { kind: 'fixed', count: 2 } });
const rasierer = product({ id: 'rasierer', name: 'Rasierer', category: 'Pflege', appliesTo: { personIds: ['papa'] }, rule: { kind: 'fixed', count: 1 } });
const kuschel = product({ id: 'kuschel', name: 'Kuscheltier', category: 'Kind', appliesTo: 'children', rule: { kind: 'fixed', count: 1 } });
const pass = product({ id: 'pass', name: 'Personalausweis', category: 'Dokumente', appliesTo: 'adults', rule: { kind: 'fixed', count: 1 } });

const trip = (over: Partial<Trip> = {}): Trip => ({
  id: 't1', name: 'Ostsee', days: 7, personIds: ['mama', 'papa', 'mia'], bags: [], positions: [],
  todos: [], celebrated: false, updatedAt: 0, ...over,
});

describe('tripDays', () => {
  test('zählt beide Tage mit', () => expect(tripDays('2027-07-12', '2027-07-18')).toBe(7));
  test('eintägige Reise', () => expect(tripDays('2027-07-12', '2027-07-12')).toBe(1));
  test('über Monatsgrenze und Zeitumstellung', () => expect(tripDays('2027-03-27', '2027-04-02')).toBe(7));
  test('Ende vor Start ergibt null', () => expect(tripDays('2027-07-18', '2027-07-12')).toBeNull());
  test('leeres Datum ergibt null', () => expect(tripDays('', '2027-07-12')).toBeNull());
  test('ungültiges Datum ergibt null', () => expect(tripDays('2027-13-40', '2027-07-12')).toBeNull());
  test('nicht existierender Tag ergibt null', () => expect(tripDays('2027-02-30', '2027-03-05')).toBeNull());
});

describe('suggestQty', () => {
  test('1 pro Tag bei 7 Tagen', () => expect(suggestQty(tshirt, mama, { days: 7 })).toBe(7));
  test('Kind-Zuschlag', () => expect(suggestQty(tshirt, mia, { days: 7 })).toBe(9));
  test('1 pro 3 Tage rundet auf', () => expect(suggestQty(hose, mama, { days: 7 })).toBe(3));
  test('Waschen begrenzt', () => expect(suggestQty(tshirt, mama, { days: 14, washFromDay: 7 })).toBe(7));
  test('nicht waschbegrenzt ignoriert Waschen', () =>
    expect(suggestQty({ ...tshirt, washLimited: false }, mama, { days: 14, washFromDay: 7 })).toBe(14));
  test('feste Anzahl', () => expect(suggestQty(fixed2, mama, { days: 21 })).toBe(2));
  test('feste Anzahl mit Kind-Zuschlag', () => expect(suggestQty({ ...fixed2, childExtra: 1 }, mia, { days: 3 })).toBe(3));
  test('Familie ohne Person bekommt keinen Kind-Zuschlag', () => expect(suggestQty({ ...kabel, childExtra: 3 }, null, { days: 7 })).toBe(2));
});

describe('ruleText', () => {
  test('pro Tag', () => expect(ruleText({ ...tshirt, childExtra: 0 })).toBe('1 pro Tag'));
  test('pro 3 Tage', () => expect(ruleText(hose)).toBe('1 pro 3 Tage'));
  test('mit Kind-Zuschlag', () => expect(ruleText(tshirt)).toBe('1 pro Tag, +2 Kind'));
  test('fest', () => expect(ruleText(fixed2)).toBe('fest 2'));
});

describe('appliesToPerson', () => {
  test('each gilt für alle', () => expect(persons.every((p) => appliesToPerson(tshirt, p))).toBe(true));
  test('children nur Kinder', () => expect(persons.map((p) => appliesToPerson(kuschel, p))).toEqual([false, false, true]));
  test('adults nur Erwachsene', () => expect(persons.map((p) => appliesToPerson(pass, p))).toEqual([true, true, false]));
  test('bestimmte Personen', () => expect(persons.map((p) => appliesToPerson(rasierer, p))).toEqual([false, true, false]));
  test('family gilt keiner einzelnen Person', () => expect(persons.some((p) => appliesToPerson(kabel, p))).toBe(false));
});

describe('buildPositions', () => {
  const positions = buildPositions([tshirt, kabel, rasierer, kuschel], persons, trip());

  test('eine Position je passender Person', () => {
    expect(positions.filter((p) => p.name === 'T-Shirt').map((p) => [p.personId, p.qty])).toEqual([
      ['mama', 7], ['papa', 7], ['mia', 9],
    ]);
  });
  test('Familien-Produkt genau einmal', () => {
    const k = positions.filter((p) => p.name === 'Ladekabel');
    expect(k).toHaveLength(1);
    expect(k[0].personId).toBe(FAMILY);
  });
  test('nur passende Personen', () => {
    expect(positions.filter((p) => p.name === 'Rasierer').map((p) => p.personId)).toEqual(['papa']);
    expect(positions.filter((p) => p.name === 'Kuscheltier').map((p) => p.personId)).toEqual(['mia']);
  });
  test('Felder der Position', () => {
    const p = positions[0];
    expect(p).toMatchObject({ productId: 'tshirt', category: 'Kleidung', suggested: 7, ruleText: '1 pro Tag, +2 Kind', checked: false, manual: false });
    expect(typeof p.id).toBe('string');
    expect(new Set(positions.map((x) => x.id)).size).toBe(positions.length);
  });
  test('Standard-Gepäckstück wird übernommen', () => {
    expect(buildPositions([{ ...tshirt, bag: 'Koffer A' }], [mama], trip())[0].bag).toBe('Koffer A');
  });
  test('nur Personen der Reise', () => {
    expect(buildPositions([tshirt], persons, trip({ personIds: ['mama'] })).map((p) => p.personId)).toEqual(['mama']);
  });
});

describe('recompute', () => {
  test('manuelle Mengen bleiben, Vorschläge werden neu', () => {
    const t = trip();
    t.positions = buildPositions([tshirt], [mama, papa], { ...t, personIds: ['mama', 'papa'] });
    t.positions[0] = { ...t.positions[0], qty: 5, manual: true, checked: true };
    const r = recompute({ ...t, days: 10 }, [tshirt], persons);
    expect(r.positions[0]).toMatchObject({ qty: 5, suggested: 10, manual: true, checked: true });
    expect(r.positions[1]).toMatchObject({ qty: 10, suggested: 10, manual: false });
  });
  test('Positionen ohne Katalog-Produkt bleiben unverändert', () => {
    const t = trip({ positions: [{ id: 'x', name: 'Drachen', category: 'Sonstiges', personId: FAMILY, qty: 1, suggested: 1, ruleText: '', checked: false, manual: true, updatedAt: 0 }] });
    expect(recompute({ ...t, days: 3 }, [], persons).positions[0].qty).toBe(1);
  });
});

describe('syncPersons', () => {
  test('neue Person bekommt Positionen der Reise-Produkte, entfernte verliert ihre', () => {
    const t = trip({ personIds: ['mama', 'papa'] });
    t.positions = buildPositions([tshirt, kabel], persons, t);
    const r = syncPersons({ ...t, personIds: ['mama', 'mia'] }, [tshirt, kabel, kuschel], persons);
    expect(r.positions.filter((p) => p.name === 'T-Shirt').map((p) => [p.personId, p.qty])).toEqual([['mama', 7], ['mia', 9]]);
    expect(r.positions.filter((p) => p.name === 'Ladekabel')).toHaveLength(1);
    // Kuscheltier war nicht in der Reise, kommt auch für Mia nicht dazu
    expect(r.positions.some((p) => p.name === 'Kuscheltier')).toBe(false);
  });
});
