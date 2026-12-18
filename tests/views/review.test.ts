import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';
import ReviewView from '../../src/views/ReviewView.svelte';
import TripView from '../../src/views/TripView.svelte';
import TripsView from '../../src/views/TripsView.svelte';
import { clearAll, put } from '../../src/lib/db';
import { buildPositions } from '../../src/lib/domain/suggest';
import { app, go, loadAll, saveTrip } from '../../src/lib/state.svelte';
import type { Product, Trip } from '../../src/lib/domain/types';

const tshirt: Product = { id: 'tshirt', name: 'T-Shirt', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 1 }, childExtra: 0, washLimited: false };
const mama = { id: 'mama', name: 'Mama', isChild: false };

function trip(id: string, start: string, end: string, days: number): Trip {
  const t: Trip = { id, name: id, start, end, days, personIds: ['mama'], bags: [], positions: [], todos: [], celebrated: false, updatedAt: 0 };
  t.positions = buildPositions([tshirt], [mama], t);
  return t;
}

beforeEach(async () => {
  await clearAll();
  await put('persons', mama);
  await put('products', tshirt);
  await loadAll();
  await saveTrip(trip('Harz', '2026-08-01', '2026-08-07', 7));
});

async function review(field: 'unbenutzt' | 'hat gefehlt', clicks: number) {
  go('review', 'Harz');
  render(ReviewView);
  for (let i = 0; i < clicks; i++) await fireEvent.click(screen.getByRole('button', { name: `T-Shirt ${field} mehr` }));
  await fireEvent.click(screen.getByRole('button', { name: 'Rückblick speichern' }));
  await vi.waitFor(() => expect(app.products[0].lastReview).toBeDefined());
  cleanup();
}

async function openNewTrip() {
  await saveTrip(trip('Rügen', '2027-07-12', '2027-07-18', 7));
  go('trip', 'Rügen');
  render(TripView);
}

test('vergangene Reise ohne Rückblick bekommt einen Hinweis', async () => {
  render(TripsView);
  await fireEvent.click(screen.getByRole('button', { name: 'Kurzer Rückblick?' }));
  expect(app.view).toBe('review');
  expect(app.tripId).toBe('Harz');
});

test('unbenutzt wird gemerkt und in der nächsten Reise angeboten', async () => {
  await review('unbenutzt', 2);
  expect(app.products[0].lastReview).toEqual({ tripId: 'Harz', missing: 0, unused: 2 });
  expect(app.products[0].rule).toEqual(tshirt.rule);
  expect(app.trips.find((t) => t.id === 'Harz')!.positions[0].review).toEqual({ missing: 0, unused: 2 });

  await openNewTrip();
  expect(screen.getByText('Letztes Mal 2 unbenutzt')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'übernehmen' }));
  const p = app.trips.find((t) => t.id === 'Rügen')!.positions[0];
  expect(p.qty).toBe(5);
  expect(p.manual).toBe(true);
  expect(screen.queryByText('Letztes Mal 2 unbenutzt')).toBeNull();
});

test('hat gefehlt erhöht beim Übernehmen', async () => {
  await review('hat gefehlt', 1);
  await openNewTrip();
  expect(screen.getByText('Letztes Mal 1 zu wenig')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'übernehmen' }));
  expect(app.trips.find((t) => t.id === 'Rügen')!.positions[0].qty).toBe(8);
});

test('Menge fällt nicht unter 0', async () => {
  await review('unbenutzt', 9);
  await saveTrip(trip('Kurz', '2027-07-12', '2027-07-13', 2));
  go('trip', 'Kurz');
  render(TripView);
  await fireEvent.click(screen.getByRole('button', { name: 'übernehmen' }));
  expect(app.trips.find((t) => t.id === 'Kurz')!.positions[0].qty).toBe(0);
});
