import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';
import TemplatesView from '../../src/views/TemplatesView.svelte';
import TodosView from '../../src/views/TodosView.svelte';
import TripEditor from '../../src/views/TripEditor.svelte';
import TripView from '../../src/views/TripView.svelte';
import { clearAll, put } from '../../src/lib/db';
import { defaultTodos } from '../../src/lib/domain/seed';
import { app, go, loadAll } from '../../src/lib/state.svelte';
import type { Product } from '../../src/lib/domain/types';

const prod = (id: string, name: string, category: string): Product => ({
  id, name, category, appliesTo: 'each', rule: { kind: 'perDays', everyDays: 1 }, childExtra: 0, washLimited: false,
});

beforeEach(async () => {
  await clearAll();
  await put('persons', { id: 'mama', name: 'Mama', isChild: false });
  for (const p of [prod('bikini', 'Bikini', 'Strand'), prod('handtuch', 'Strandtuch', 'Strand'), prod('creme', 'Sonnencreme', 'Strand'), prod('schal', 'Schal', 'Winter')]) await put('products', p);
  await loadAll();
  go('trips');
});

async function newTrip(templateName?: string) {
  render(TripEditor, { onclose: () => {} });
  await fireEvent.input(screen.getByLabelText('Name'), { target: { value: 'Rügen' } });
  await fireEvent.input(screen.getByLabelText('Dauer in Tagen'), { target: { value: '3' } });
  await fireEvent.click(screen.getByLabelText('Mama'));
  if (templateName) await fireEvent.change(screen.getByLabelText('Vorlage'), { target: { value: app.templates.find((t) => t.name === templateName)!.id } });
  await fireEvent.click(screen.getByRole('button', { name: 'Reise anlegen' }));
  await vi.waitFor(() => expect(app.view).toBe('trip'));
  cleanup();
  return app.trips.find((t) => t.id === app.tripId)!;
}

test('Vorlage anlegen und daraus eine Reise bauen', async () => {
  render(TemplatesView);
  await fireEvent.click(screen.getByRole('button', { name: 'Neue Vorlage' }));
  const dlg = screen.getByRole('dialog');
  await fireEvent.input(within(dlg).getByLabelText('Name'), { target: { value: 'Strand' } });
  for (const n of ['Bikini', 'Strandtuch', 'Sonnencreme']) await fireEvent.click(within(dlg).getByLabelText(n));
  await fireEvent.input(within(dlg).getByLabelText('To-dos, eins pro Zeile'), { target: { value: 'Pflanzen gießen\n' } });
  await fireEvent.click(within(dlg).getByRole('button', { name: 'Speichern' }));
  await vi.waitFor(() => expect(app.templates).toHaveLength(1));
  expect(app.templates[0]).toMatchObject({ name: 'Strand', todos: ['Pflanzen gießen'] });
  expect([...app.templates[0].productIds].sort()).toEqual(['bikini', 'creme', 'handtuch']);
  cleanup();

  const t = await newTrip('Strand');
  expect(t.positions.map((p) => p.name).sort()).toEqual(['Bikini', 'Sonnencreme', 'Strandtuch']);
  expect(t.positions.every((p) => p.qty === 3)).toBe(true);
  expect(t.todos.map((d) => d.text)).toEqual(['Pflanzen gießen']);
});

test('ohne Vorlage werden die Standard-To-dos vorgeschlagen', async () => {
  const t = await newTrip();
  expect(t.todos.map((d) => d.text)).toEqual(defaultTodos);
  expect(t.positions).toHaveLength(4);
});

test('Als Vorlage speichern übernimmt Produkte und To-dos', async () => {
  await newTrip();
  render(TripView);
  await fireEvent.click(screen.getByRole('button', { name: 'Als Vorlage speichern' }));
  await vi.waitFor(() => expect(app.templates).toHaveLength(1));
  expect(app.templates[0].name).toBe('Rügen');
  expect(app.templates[0].productIds.sort()).toEqual(['bikini', 'creme', 'handtuch', 'schal']);
  expect(app.templates[0].todos).toEqual(defaultTodos);
});

test('To-do abhaken bleibt nach Neuladen abgehakt', async () => {
  await newTrip();
  render(TodosView);
  await fireEvent.click(screen.getByRole('button', { name: 'Herd aus abhaken' }));
  await vi.waitFor(async () => {
    await loadAll();
    expect(app.trips[0].todos.find((d) => d.text === 'Herd aus')!.done).toBe(true);
  });
});

test('eigenes To-do zur Reise hinzufügen', async () => {
  await newTrip();
  render(TodosView);
  await fireEvent.input(screen.getByLabelText('Neues To-do'), { target: { value: 'Nachbarn Schlüssel geben' } });
  await fireEvent.submit(screen.getByLabelText('Neues To-do').closest('form')!);
  await vi.waitFor(() => expect(app.trips[0].todos.at(-1)!.text).toBe('Nachbarn Schlüssel geben'));
});
