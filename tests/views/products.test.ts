import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';
import PersonsView from '../../src/views/PersonsView.svelte';
import ProductsView from '../../src/views/ProductsView.svelte';
import { clearAll } from '../../src/lib/db';
import { app, loadAll } from '../../src/lib/state.svelte';

beforeEach(async () => {
  await clearAll();
  await loadAll();
});

test('Person anlegen mit Kind-Kennzeichen', async () => {
  render(PersonsView);
  await fireEvent.input(screen.getByLabelText('Name'), { target: { value: 'Mia' } });
  await fireEvent.click(screen.getByLabelText('Kind'));
  await fireEvent.click(screen.getByRole('button', { name: 'Person hinzufügen' }));
  expect(await screen.findByText('Mia')).toBeInTheDocument();
  expect(screen.getByText('Kind', { selector: '.badge' })).toBeInTheDocument();
  expect(app.persons).toMatchObject([{ name: 'Mia', isChild: true }]);
});

test('leerer Katalog bietet Beispiel-Produkte an', async () => {
  render(ProductsView);
  await fireEvent.click(screen.getByRole('button', { name: 'Beispiel-Produkte laden' }));
  expect(await screen.findByText('Sonnencreme 50+')).toBeInTheDocument();
  expect(app.products.length).toBeGreaterThanOrEqual(25);
});

test('Produkt anlegen erscheint unter seiner Kategorie mit Regeltext', async () => {
  render(ProductsView);
  await fireEvent.click(screen.getByRole('button', { name: 'Neues Produkt' }));
  const dlg = screen.getByRole('dialog');
  const save = within(dlg).getByRole('button', { name: 'Speichern' });
  expect(save).toBeDisabled();
  await fireEvent.input(within(dlg).getByLabelText('Name'), { target: { value: 'Pulli' } });
  await fireEvent.input(within(dlg).getByLabelText('Kategorie'), { target: { value: 'Kleidung' } });
  await fireEvent.change(within(dlg).getByLabelText('Regel'), { target: { value: 'perDays' } });
  await fireEvent.input(within(dlg).getByLabelText('Alle wie viele Tage'), { target: { value: '3' } });
  await fireEvent.change(within(dlg).getByLabelText('Gilt für'), { target: { value: 'each' } });
  expect(save).toBeEnabled();
  await fireEvent.click(save);
  const group = await screen.findByRole('region', { name: 'Kleidung' });
  expect(within(group).getByText('Pulli')).toBeInTheDocument();
  expect(within(group).getByText('1 pro 3 Tage')).toBeInTheDocument();
  expect(app.products[0]).toMatchObject({ name: 'Pulli', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 3 }, childExtra: 0, washLimited: false });
});

test('Suche filtert nach Name', async () => {
  render(ProductsView);
  await fireEvent.click(screen.getByRole('button', { name: 'Beispiel-Produkte laden' }));
  await screen.findByText('Kuscheltier');
  await fireEvent.input(screen.getByRole('searchbox', { name: 'Suchen' }), { target: { value: 'kuschel' } });
  expect(screen.getByText('Kuscheltier')).toBeInTheDocument();
  expect(screen.queryByText('T-Shirt')).toBeNull();
});

test('Produkt bearbeiten und löschen', async () => {
  render(ProductsView);
  await fireEvent.click(screen.getByRole('button', { name: 'Beispiel-Produkte laden' }));
  await fireEvent.click(await screen.findByRole('button', { name: 'Kuscheltier bearbeiten' }));
  const dlg = screen.getByRole('dialog');
  await fireEvent.input(within(dlg).getByLabelText('Name'), { target: { value: 'Hase' } });
  await fireEvent.click(within(dlg).getByRole('button', { name: 'Speichern' }));
  expect(await screen.findByText('Hase')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Hase bearbeiten' }));
  await fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Löschen' }));
  await vi.waitFor(() => expect(screen.queryByText('Hase')).toBeNull());
});
