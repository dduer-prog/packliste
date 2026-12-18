import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import SendDialog from '../../src/components/SendDialog.svelte';
import MobileView from '../../src/views/MobileView.svelte';
import { clearAll } from '../../src/lib/db';
import { encodeSnapshot, LINK_WARN_LENGTH, type Snapshot } from '../../src/lib/share/codec';
import { listReceived, saveReceived } from '../../src/lib/share/received';
import { loadAll } from '../../src/lib/state.svelte';
import type { Position, Trip } from '../../src/lib/domain/types';

const pos = (id: string, name: string, category: string, personId = 'mama', qty = 1): Position => ({
  id, name, category, personId, qty, suggested: qty, ruleText: '', checked: false, manual: false, updatedAt: 0,
});
const trip = (positions: Position[]): Trip => ({
  id: 't1', name: 'Ostsee', destination: 'Zingst', start: '2027-07-12', end: '2027-07-18', days: 7, personIds: ['mama'], bags: [],
  positions, todos: [{ id: 'd1', text: 'Herd aus', done: false }], celebrated: false, updatedAt: 0,
});
const snap = (over: Partial<Snapshot> = {}): Snapshot => ({
  v: 1, tripId: 't1', name: 'Ostsee', days: 7, persons: [{ id: 'mama', name: 'Mama' }],
  items: [
    { id: 'a', name: 'T-Shirt', category: 'Kleidung', personId: 'mama', qty: 7, checked: false },
    { id: 'b', name: 'Socken', category: 'Kleidung', personId: 'mama', qty: 7, checked: false },
    { id: 'c', name: 'Ladekabel', category: 'Technik', personId: 'family', qty: 2, checked: false },
  ],
  todos: [], ...over,
});

beforeEach(async () => {
  await clearAll();
  await loadAll();
  history.replaceState(null, '', '/packliste/');
});
afterEach(() => vi.unstubAllGlobals());

test('SendDialog zeigt Link und QR-Code, kopiert in die Zwischenablage', async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
  render(SendDialog, { trip: trip([pos('a', 'T-Shirt', 'Kleidung')]), onclose: () => {} });
  const link = await screen.findByLabelText('Link zur Liste');
  await vi.waitFor(() => expect((link as HTMLInputElement).value).toMatch(/\/packliste\/#l=/));
  expect(await screen.findByRole('img', { name: 'QR-Code' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Teilen' })).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Link kopieren' }));
  expect(writeText).toHaveBeenCalledWith((link as HTMLInputElement).value);
  expect(await screen.findByText('Kopiert')).toBeInTheDocument();
});

test('Teilen gibt es nur mit navigator.share, langer Link warnt', async () => {
  vi.stubGlobal('navigator', { ...navigator, share: vi.fn(async () => {}) });
  // zufällige Namen lassen sich kaum komprimieren
  const many = Array.from({ length: 400 }, (_, i) => pos(`p${i}`, `${i}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`, 'K'));
  render(SendDialog, { trip: trip(many), onclose: () => {} });
  const link = await screen.findByLabelText('Link zur Liste');
  await vi.waitFor(() => expect((link as HTMLInputElement).value.length).toBeGreaterThan(LINK_WARN_LENGTH));
  expect(screen.getByRole('button', { name: 'Teilen' })).toBeInTheDocument();
  expect(screen.getByText(/Der Link ist sehr lang/)).toBeInTheDocument();
});

test('gültiger Link öffnet die Liste, Abhaken speichert, Hash verschwindet', async () => {
  history.replaceState(null, '', `/packliste/#l=${await encodeSnapshot(snap())}`);
  render(MobileView);
  const kleidung = await screen.findByRole('region', { name: 'Kleidung' });
  expect(location.hash).toBe('');
  await fireEvent.click(within(kleidung).getByRole('button', { name: /T-Shirt/ }));
  await vi.waitFor(async () => expect((await listReceived())[0].items.find((i) => i.id === 'a')!.checked).toBe(true));
  // abgehakte Zeile rutscht ans Ende ihrer Kategorie
  const names = within(kleidung).getAllByRole('button').map((b) => b.textContent);
  expect(names[0]).toMatch(/Socken/);
  expect(names[1]).toMatch(/T-Shirt/);
});

test('gleicher Link mit geänderter Menge behält die Häkchen', async () => {
  const s = await saveReceived(snap());
  s.items[0].checked = true;
  await saveReceived(s);
  const changed = snap();
  changed.items[0].qty = 9;
  history.replaceState(null, '', `/packliste/#l=${await encodeSnapshot(changed)}`);
  render(MobileView);
  const btn = await screen.findByRole('button', { name: /T-Shirt/ });
  expect(btn).toHaveAttribute('aria-pressed', 'true');
  expect(btn).toHaveTextContent('9');
});

test('kaputter Link meldet sich und lässt Listen unverändert', async () => {
  await saveReceived(snap());
  history.replaceState(null, '', '/packliste/#l=kaputt');
  render(MobileView);
  expect(await screen.findByText('Dieser Link ist unvollständig')).toBeInTheDocument();
  expect(await listReceived()).toHaveLength(1);
});

test('ohne Link: Anleitung, Link einfügen liest die Zwischenablage', async () => {
  const code = await encodeSnapshot(snap({ name: 'Harz' }));
  vi.stubGlobal('navigator', { ...navigator, clipboard: { readText: async () => `http://x/packliste/#l=${code}` } });
  render(MobileView);
  expect(await screen.findByText(/Teilen → Zum Home-Bildschirm/)).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Link einfügen' }));
  expect(await screen.findByRole('heading', { name: 'Harz' })).toBeInTheDocument();
});

test('Übersicht zeigt empfangene Listen', async () => {
  await saveReceived(snap());
  render(MobileView);
  await fireEvent.click(await screen.findByRole('button', { name: /Ostsee/ }));
  expect(await screen.findByRole('region', { name: 'Technik' })).toBeInTheDocument();
});
