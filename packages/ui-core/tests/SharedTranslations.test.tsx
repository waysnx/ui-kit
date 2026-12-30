import { createRequire } from 'node:module';
import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { TranslationProvider } from '@waysnx/ui-i18n';
import { TranslationProvider as CoreProvider } from '../src/i18n';
import { Alert } from '../../ui-feedback/src/components/Alert/Alert';
import { Select } from '../src/components/Select/Select';

afterEach(cleanup);

function Controls() {
  return <><Select options={[]} /><Alert message="Notice" /></>;
}

it('updates Select and Alert together without remounting the controls', () => {
  expect(CoreProvider).toBe(TranslationProvider);
  const view = render(<TranslationProvider><Controls /></TranslationProvider>);
  const select = screen.getByRole('combobox');
  const close = screen.getByRole('button', { name: 'Close alert' });
  expect(select.textContent).toContain('Select...');
  view.rerender(
    <TranslationProvider locale="fr" messages={{ 'select.placeholder': 'Choisir', 'alert.close': 'Fermer' }}>
      <Controls />
    </TranslationProvider>,
  );
  expect(screen.getByRole('combobox')).toBe(select);
  expect(select.textContent).toContain('Choisir');
  expect(screen.getByRole('button', { name: 'Fermer' })).toBe(close);
});

it('keeps the English fallback when the provider is omitted', () => {
  render(<Controls />);
  expect(screen.getByRole('combobox').textContent).toContain('Select...');
  expect(screen.getByRole('button', { name: 'Close alert' })).toBeTruthy();
});

it('shares translations across CommonJS and ESM entry points', () => {
  const cjs = createRequire(import.meta.url)('@waysnx/ui-i18n') as typeof import('@waysnx/ui-i18n');
  render(<cjs.TranslationProvider messages={{ 'alert.close': 'Dismiss notice' }}>
    <Controls />
  </cjs.TranslationProvider>);
  expect(screen.getByRole('button', { name: 'Dismiss notice' })).toBeTruthy();
});

it('isolates two provider trees even with a shared context', () => {
  render(<>
    <TranslationProvider messages={{ 'alert.close': 'Dismiss A' }}><Controls /></TranslationProvider>
    <TranslationProvider messages={{ 'alert.close': 'Dismiss B' }}><Controls /></TranslationProvider>
  </>);
  expect(screen.getByRole('button', { name: 'Dismiss A' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Dismiss B' })).toBeTruthy();
});
