import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import BackupView from '../../src/views/BackupView.svelte';
import Sidebar from '../../src/components/Sidebar.svelte';
import { clearAll, put } from '../../src/lib/db';
import { app, loadAll } from '../../src/lib/state.svelte';

const fileOf = (text: string) => new File([text], 'sicherung.json', { type: 'application/json' });
const backup = JSON.stringify({ app: 'packliste', formatVersion: 1, exportedAt: 1, persons: [{ id: 'oma', name: 'Oma', isChild: false }], products: [], templates: [], trips: [] });

beforeEach(async () => {
  await clearAll();
  await put('persons', { id: 'mama', name: 'Mama', isChild: false });
  await loadAll();
});
afterEach(() => vi.restoreAllMocks());

test('Sicherung herunterladen benennt die Datei nach dem Datum und aktualisiert die Seitenleiste', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {});
  render(Sidebar);
  render(BackupView);
  expect(screen.getByText('Sicherung fällig')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Sicherung herunterladen' }));
  await vi.waitFor(() => expect(click).toHaveBeenCalled());
  const a = click.mock.contexts[0] as HTMLAnchorElement;
  expect(a.download).toBe(`packliste-sicherung-${new Date().toISOString().slice(0, 10)}.json`);
  expect(await screen.findByText(/Zuletzt gesichert am/)).toBeInTheDocument();
});

test('Sicherung laden fragt erst und ersetzt dann', async () => {
  render(BackupView);
  await fireEvent.change(screen.getByLabelText('Sicherung laden'), { target: { files: [fileOf(backup)] } });
  expect(await screen.findByText('Alle aktuellen Daten ersetzen?')).toBeInTheDocument();
  expect(app.persons.map((p) => p.name)).toEqual(['Mama']);
  await fireEvent.click(screen.getByRole('button', { name: 'Ersetzen' }));
  await vi.waitFor(() => expect(app.persons.map((p) => p.name)).toEqual(['Oma']));
  expect(await screen.findByText('Sicherung geladen')).toBeInTheDocument();
});

test('Abbrechen lässt alles, wie es ist', async () => {
  render(BackupView);
  await fireEvent.change(screen.getByLabelText('Sicherung laden'), { target: { files: [fileOf(backup)] } });
  await fireEvent.click(await screen.findByRole('button', { name: 'Abbrechen' }));
  await loadAll();
  expect(app.persons.map((p) => p.name)).toEqual(['Mama']);
});

test('kaputte Datei meldet den Grund und ändert nichts', async () => {
  render(BackupView);
  await fireEvent.change(screen.getByLabelText('Sicherung laden'), { target: { files: [fileOf('{"app":"etwas"}')] } });
  await fireEvent.click(await screen.findByRole('button', { name: 'Ersetzen' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('stammt nicht aus der Packliste');
  await loadAll();
  expect(app.persons.map((p) => p.name)).toEqual(['Mama']);
});
