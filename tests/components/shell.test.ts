import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { beforeEach, expect, test } from 'vitest';
import App from '../../src/App.svelte';
import ProgressRing from '../../src/components/ProgressRing.svelte';
import { clearAll, put, setMeta } from '../../src/lib/db';
import { app } from '../../src/lib/state.svelte';
import type { Trip } from '../../src/lib/domain/types';

const trip = (id: string, name: string, end?: string): Trip => ({
  id, name, end, days: 3, personIds: [], bags: [], positions: [], todos: [], celebrated: false, updatedAt: 0,
});

beforeEach(async () => {
  await clearAll();
  app.view = 'trips';
  app.tripId = undefined;
});

test('Seitenleiste zeigt die Bereiche', async () => {
  render(App);
  const nav = await screen.findByRole('navigation', { name: 'Hauptmenü' });
  for (const n of ['Reisen', 'Meine Produkte', 'Personen', 'Vorlagen', 'Vor der Abfahrt', 'Sicherung'])
    expect(within(nav).getByRole('button', { name: new RegExp(n) })).toBeInTheDocument();
});

test('anstehende und vergangene Reisen getrennt', async () => {
  await put('trips', trip('a', 'Ostsee', '2999-07-18'));
  await put('trips', trip('b', 'Skiurlaub', '2020-02-14'));
  render(App);
  const upcoming = await screen.findByRole('group', { name: 'Anstehend' });
  expect(await within(upcoming).findByText('Ostsee')).toBeInTheDocument();
  expect(within(screen.getByRole('group', { name: 'Vergangen' })).getByText('Skiurlaub')).toBeInTheDocument();
});

test('Klick auf Meine Produkte wechselt die Ansicht', async () => {
  render(App);
  const nav = await screen.findByRole('navigation', { name: 'Hauptmenü' });
  await fireEvent.click(within(nav).getByRole('button', { name: /Meine Produkte/ }));
  expect(app.view).toBe('products');
});

test('Hinweis bei fälliger Sicherung', async () => {
  render(App);
  expect(await screen.findByText('Sicherung fällig')).toBeInTheDocument();
});

test('kein Hinweis nach frischer Sicherung', async () => {
  await setMeta({ lastBackup: Date.now() });
  render(App);
  expect(await screen.findByText(/Zuletzt gesichert am/)).toBeInTheDocument();
  expect(screen.queryByText('Sicherung fällig')).toBeNull();
});

test('Fortschrittsring', () => {
  render(ProgressRing, { done: 3, total: 4 });
  expect(screen.getByText('75 %')).toBeInTheDocument();
  expect(screen.getByText('3 von 4')).toBeInTheDocument();
});
