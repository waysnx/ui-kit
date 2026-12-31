import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm, type FormLayoutLoader } from '../../ui-form-builder/src/DynamicForm';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const schema = (title: string) => ({
  type: 'object' as const, properties: { name: { type: 'string', title } },
});

it('uses the supplied loader and ignores results from an obsolete request', async () => {
  let finishFirst!: (value: { schema: ReturnType<typeof schema> }) => void;
  const signals: AbortSignal[] = [];
  const loader: FormLayoutLoader = vi.fn((id, { signal }) => {
    signals.push(signal);
    return id === 'first'
      ? new Promise(resolve => { finishFirst = resolve; })
      : Promise.resolve({ schema: schema('Second') });
  });
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const { rerender } = render(<DynamicForm formLayoutId="first" loadFormLayout={loader} />);
  await waitFor(() => expect(finishFirst).toBeDefined());
  rerender(<DynamicForm formLayoutId="second" loadFormLayout={loader} />);
  expect(await screen.findByRole('textbox', { name: 'Second' })).toBeTruthy();
  expect(signals[0].aborted).toBe(true);
  finishFirst({ schema: schema('First') });
  await waitFor(() => expect(screen.queryByRole('textbox', { name: 'First' })).toBeNull());
  expect(fetch).not.toHaveBeenCalled();
});

it('reports loader errors and recovers when the ID changes', async () => {
  const loader: FormLayoutLoader = async id => {
    if (id === 'bad') throw new Error('Layout unavailable');
    return { schema: schema('Recovered') };
  };
  const { rerender } = render(<DynamicForm formLayoutId="bad" loadFormLayout={loader} />);
  expect(await screen.findByText('Layout unavailable')).toBeTruthy();
  rerender(<DynamicForm formLayoutId="good" loadFormLayout={loader} />);
  expect(await screen.findByRole('textbox', { name: 'Recovered' })).toBeTruthy();
});

it('retains the default API loader when no override is supplied', async () => {
  const fetch = vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ schema: JSON.stringify(schema('Default')) }),
  });
  vi.stubGlobal('fetch', fetch);
  render(<DynamicForm formLayoutId="a/b" />);
  expect(await screen.findByRole('textbox', { name: 'Default' })).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('a%2Fb'), { signal: expect.any(AbortSignal) });
});
