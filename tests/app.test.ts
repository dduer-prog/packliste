import { render, screen } from '@testing-library/svelte';
import { expect, test, vi } from 'vitest';
import App from '../src/App.svelte';

test('zeigt den Namen der App', () => {
  render(App);
  expect(screen.getAllByText('Packliste').length).toBeGreaterThan(0);
});

test('Handy: volle App ohne Hash, empfangene Listen bei #l=', async () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} }));
  const first = render(App);
  expect((await screen.findAllByRole('button', { name: /Reisen/ })).length).toBeGreaterThan(0);
  expect(screen.queryByText('So kommt die Liste aufs Handy')).toBeNull();
  first.unmount();

  location.hash = '#l=kaputt';
  render(App);
  expect(await screen.findByText('So kommt die Liste aufs Handy')).toBeInTheDocument();
  vi.unstubAllGlobals();
});
