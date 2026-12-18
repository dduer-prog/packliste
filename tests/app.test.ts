import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import App from '../src/App.svelte';

test('zeigt den Namen der App', () => {
  render(App);
  expect(screen.getAllByText('Packliste').length).toBeGreaterThan(0);
});
