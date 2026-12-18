import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import TripView from '../../src/views/TripView.svelte';
import { clearAll } from '../../src/lib/db';
import { app, go, loadAll, saveTrip } from '../../src/lib/state.svelte';
import type { Position, Trip } from '../../src/lib/domain/types';

const runSparks = vi.hoisted(() => vi.fn(() => () => {}));
vi.mock('../../src/lib/sparks', () => ({ runSparks }));

const HEADLINES = ['Alles im Koffer', 'Fertig gepackt', 'Nichts vergessen'];
const pos = (id: string, name: string, checked: boolean): Position => ({
  id, name, category: 'K', personId: 'family', qty: 1, suggested: 1, ruleText: 'fest 1', checked, manual: false, updatedAt: 0,
});

beforeEach(async () => {
  runSparks.mockClear();
  await clearAll();
  await loadAll();
  const t: Trip = {
    id: 't', name: 'Ostsee', destination: 'Ostsee', days: 7, personIds: ['a', 'b', 'c'], bags: [], celebrated: false, updatedAt: 0,
    positions: [pos('1', 'Hut', true), pos('2', 'Buch', false)],
    todos: [{ id: 'd', text: 'Herd aus', done: false }],
  };
  await saveTrip(t);
  go('trip', 't');
});
afterEach(() => vi.unstubAllGlobals());

const finale = () => screen.queryByRole('dialog', { name: 'Fertig gepackt' });

test('letztes Häkchen zeigt die Feier, auch wenn To-dos offen sind', async () => {
  render(TripView);
  expect(finale()).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Buch abhaken' }));
  const dlg = await screen.findByRole('dialog', { name: 'Fertig gepackt' });
  expect(HEADLINES).toContain(dlg.querySelector('h2')!.textContent);
  expect(dlg).toHaveTextContent(/· 2 Positionen für 3 Personen/);
  expect(app.trips[0].celebrated).toBe(true);
  expect(runSparks).toHaveBeenCalledOnce();
  await fireEvent.click(screen.getByRole('button', { name: 'Gute Reise' }));
  expect(finale()).toBeNull();
});

test('bereits gefeierte Reise zeigt beim Öffnen keine Feier, erneutes Abhaken schon', async () => {
  render(TripView);
  await fireEvent.click(screen.getByRole('button', { name: 'Buch abhaken' }));
  await screen.findByRole('dialog', { name: 'Fertig gepackt' });
  cleanup();
  render(TripView);
  expect(finale()).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Buch abhaken' }));
  expect(app.trips[0].celebrated).toBe(false);
  await fireEvent.click(screen.getByRole('button', { name: 'Buch abhaken' }));
  expect(await screen.findByRole('dialog', { name: 'Fertig gepackt' })).toBeInTheDocument();
});

test('bei reduzierter Bewegung keine Funken', async () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }));
  render(TripView);
  await fireEvent.click(screen.getByRole('button', { name: 'Buch abhaken' }));
  await screen.findByRole('dialog', { name: 'Fertig gepackt' });
  expect(runSparks).not.toHaveBeenCalled();
});
