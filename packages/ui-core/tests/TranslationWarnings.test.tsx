import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('warns once for a missing provider in development', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { useTranslation } = await import('../../ui-i18n/src/TranslationProvider');
  function Consumer() {
    return <span>{useTranslation().locale}</span>;
  }
  const view = render(<Consumer />);
  view.rerender(<Consumer />);
  expect(warn.mock.calls.filter(([message]) => String(message).includes('No TranslationProvider'))).toHaveLength(1);
});

it('keeps the English fallback quiet in production', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { useTranslation } = await import('../../ui-i18n/src/TranslationProvider');
  function Consumer() {
    return <span>{useTranslation().locale}</span>;
  }
  const view = render(<Consumer />);
  expect(view.container.textContent).toBe('en');
  expect(warn).not.toHaveBeenCalled();
});
