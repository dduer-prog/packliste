import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';
import TripEditor from '../../src/views/TripEditor.svelte';
import TripView from '../../src/views/TripView.svelte';
import TripsView from '../../src/views/TripsView.svelte';
import { clearAll, put } from '../../src/lib/db';
import { app, go, loadAll } from '../../src/lib/state.svelte';
import type { Person, Product } from '../../src/lib/domain/types';

const persons: Person[] = [
  { id: 'mama', name: 'Mama', isChild: false },
  { id: 'papa', name: 'Papa', isChild: false },
  { id: 'mia', name: 'Mia', isChild: true },
];
const shirts = () => Object.fromEntries(app.trips[0].positions.filter((p) => p.name === 'T-Shirt').map((p) => [p.personId, p]));
const products: Product[] = [
  { id: 'tshirt', name: 'T-Shirt', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 1 }, childExtra: 2, washLimited: true, bag: 'Koffer' },
  { id: 'kabel', name: 'Ladekabel', category: 'Technik', appliesTo: 'family', rule: { kind: 'fixed', count: 2 }, childExtra: 0, washLimited: false },
];

beforeEach(async () => {
  await clearAll();
  for (const p of persons) await put('persons', p);
  for (const p of products) await put('products', p);
  await loadAll();
  go('trips');
});

async function createOstsee() {
  const onclose = vi.fn();
  render(TripEditor, { onclose });
  await fireEvent.input(screen.getByLabelText('Name'), { target: { value: 'Ostsee' } });
  await fireEvent.input(screen.getByLabelText('Start'), { target: { value: '2027-07-12' } });
  await fireEvent.input(screen.getByLabelText('Ende'), { target: { value: '2027-07-18' } });
  for (const n of ['Mama', 'Papa', 'Mia']) await fireEvent.click(screen.getByLabelText(n));
  await fireEvent.click(screen.getByRole('button', { name: 'Reise anlegen' }));
  await vi.waitFor(() => expect(app.view).toBe('trip'));
  return app.trips[0];
}

test('neue Reise berechnet Dauer und Vorschläge', async () => {
  const t = await createOstsee();
  expect(t.days).toBe(7);
  const s = shirts();
  expect([s.mama.qty, s.papa.qty, s.mia.qty]).toEqual([7, 7, 9]);
  expect(t.positions.filter((p) => p.name === 'Ladekabel')).toHaveLength(1);
  expect(app.view).toBe('trip');
  expect(app.tripId).toBe(t.id);
});

test('Ende vor Start verhindert Speichern', async () => {
  render(TripEditor, { onclose: () => {} });
  await fireEvent.input(screen.getByLabelText('Name'), { target: { value: 'X' } });
  await fireEvent.input(screen.getByLabelText('Start'), { target: { value: '2027-07-18' } });
  await fireEvent.input(screen.getByLabelText('Ende'), { target: { value: '2027-07-12' } });
  expect(screen.getByText('Enddatum liegt vor dem Start')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reise anlegen' })).toBeDisabled();
});

test('Dauer ohne Daten direkt eintippen', async () => {
  render(TripEditor, { onclose: () => {} });
  await fireEvent.input(screen.getByLabelText('Name'), { target: { value: 'Oma' } });
  const days = screen.getByLabelText('Dauer in Tagen');
  await fireEvent.input(days, { target: { value: '0' } });
  expect(screen.getByRole('button', { name: 'Reise anlegen' })).toBeDisabled();
  await fireEvent.input(days, { target: { value: '5' } });
  expect(screen.getByRole('button', { name: 'Reise anlegen' })).toBeEnabled();
});

async function openTrip() {
  const t = await createOstsee();
  cleanup();
  render(TripView);
  return t;
}

test('Abhaken ändert Häkchen und Fortschritt', async () => {
  await openTrip();
  expect(screen.getByText('0 von 4')).toBeInTheDocument();
  const box = screen.getAllByRole('button', { name: 'T-Shirt abhaken' })[0];
  await fireEvent.click(box);
  expect(box).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('1 von 4')).toBeInTheDocument();
  await vi.waitFor(() => expect(app.trips[0].positions.filter((p) => p.checked)).toHaveLength(1));
});

test('Mengen-Knopf erhöht und markiert als manuell', async () => {
  await openTrip();
  await fireEvent.click(screen.getAllByRole('button', { name: 'T-Shirt mehr' })[0]);
  const p = Object.values(shirts()).find((x) => x.manual)!;
  expect(p.qty).toBe(p.suggested + 1);
  expect(p.manual).toBe(true);
});

test('Ansicht nach Person und Personen-Filter', async () => {
  await openTrip();
  await fireEvent.click(screen.getByRole('tab', { name: 'Nach Person' }));
  for (const n of ['Mama', 'Papa', 'Mia', 'Familie']) expect(screen.getByRole('region', { name: n })).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('tab', { name: 'Nach Kategorie' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Papa', pressed: false }));
  expect(screen.getAllByRole('button', { name: 'T-Shirt abhaken' })).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Ladekabel abhaken' })).toBeNull();
});

test('Dauer ändern fragt nach Neuberechnung, manuelle Mengen bleiben', async () => {
  await openTrip();
  await fireEvent.click(screen.getAllByRole('button', { name: 'T-Shirt mehr' })[0]);
  const manualId = Object.values(shirts()).find((x) => x.manual)!.personId;
  await fireEvent.click(screen.getByRole('button', { name: 'Reise bearbeiten' }));
  const dlg = screen.getByRole('dialog');
  await fireEvent.input(within(dlg).getByLabelText('Ende'), { target: { value: '2027-07-21' } });
  await fireEvent.click(within(dlg).getByRole('button', { name: 'Speichern' }));
  await fireEvent.click(await screen.findByRole('button', { name: 'Neu berechnen' }));
  await vi.waitFor(() => expect(app.trips[0].days).toBe(10));
  const s = shirts();
  const fresh = { mama: 10, papa: 10, mia: 12 } as Record<string, number>;
  for (const id of ['mama', 'papa', 'mia']) expect(s[id].qty).toBe(id === manualId ? fresh[id] - 3 + 1 : fresh[id]);
});

test('Freitext-Position mit Übernahme in den Katalog', async () => {
  await openTrip();
  await fireEvent.click(screen.getByRole('button', { name: 'Position hinzufügen' }));
  const dlg = screen.getByRole('dialog');
  await fireEvent.input(within(dlg).getByLabelText('Name'), { target: { value: 'Drachen' } });
  await fireEvent.change(within(dlg).getByLabelText('Für'), { target: { value: 'family' } });
  await fireEvent.click(within(dlg).getByLabelText('Im Katalog speichern'));
  await fireEvent.click(within(dlg).getByRole('button', { name: 'Hinzufügen' }));
  await vi.waitFor(() => expect(app.trips[0].positions.some((p) => p.name === 'Drachen')).toBe(true));
  expect(app.products.some((p) => p.name === 'Drachen')).toBe(true);
});

test('Gepäckstück zuweisen', async () => {
  await openTrip();
  const bag = screen.getAllByRole('combobox', { name: 'Ladekabel Gepäckstück' })[0];
  await fireEvent.input(bag, { target: { value: 'Handgepäck' } });
  await fireEvent.change(bag, { target: { value: 'Handgepäck' } });
  await vi.waitFor(() => expect(app.trips[0].positions.find((p) => p.name === 'Ladekabel')!.bag).toBe('Handgepäck'));
  expect(app.trips[0].bags).toContain('Handgepäck');
});

test('Nochmal so dupliziert ohne Häkchen', async () => {
  await openTrip();
  await fireEvent.click(screen.getAllByRole('button', { name: 'T-Shirt abhaken' })[0]);
  await fireEvent.click(screen.getByRole('button', { name: 'Nochmal so' }));
  await vi.waitFor(() => expect(app.trips).toHaveLength(2));
  const copy = app.trips[1];
  expect(copy.name).toBe('Ostsee (Kopie)');
  expect(copy.positions.every((p) => !p.checked)).toBe(true);
  expect(copy.celebrated).toBe(false);
});

test('Reiseübersicht zeigt Karten und Neue Reise', async () => {
  await createOstsee();
  render(TripsView);
  expect(screen.getByRole('button', { name: /Ostsee/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Neue Reise' })).toBeInTheDocument();
});
