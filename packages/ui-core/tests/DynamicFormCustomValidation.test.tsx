import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormApi } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);
const schema = { type: 'object' as const, properties: {
  password: { type: 'string', title: 'Password' },
  confirm: { type: 'string', title: 'Confirm' },
} };

it('blocks submission for cross-field and external errors, and accepts after correction', async () => {
  const submit = vi.fn();
  const validators = [async (data: Record<string, any>) =>
    data.password === data.confirm ? {} : { confirm: 'Values must match' }];
  const view = render(<DynamicForm schema={schema} formData={{ password: 'a', confirm: 'b' }}
    validators={validators} onSubmit={submit} errors={{ password: 'Server error' }} />);
  const form = view.container.querySelector('form')!;
  await act(async () => { fireEvent.submit(form); });
  expect(submit).not.toHaveBeenCalled();
  expect(view.getAllByRole('alert').map(element => element.textContent)).toEqual(
    expect.arrayContaining(['Values must match', 'Server error']),
  );
  view.rerender(<DynamicForm schema={schema} formData={{ password: 'a', confirm: 'b' }}
    validators={validators} onSubmit={submit} errors={{}} />);
  expect(view.queryAllByText('Server error')).toHaveLength(0);
  fireEvent.change(view.getByRole('textbox', { name: 'Confirm' }), { target: { value: 'a' } });
  await act(async () => { fireEvent.submit(form); });
  expect(submit).toHaveBeenCalledOnce();
});

it('aborts stale validation on edits and exposes async validation through the form API', async () => {
  let finish!: (errors: Record<string, string>) => void;
  let signal!: AbortSignal;
  let api!: DynamicFormApi;
  const submit = vi.fn();
  const validators = [(_data: Record<string, any>, options: { signal: AbortSignal }) => {
    signal = options.signal;
    return new Promise<Record<string, string>>(resolve => { finish = resolve; });
  }];
  const view = render(<DynamicForm schema={schema} validators={validators} onSubmit={submit}
    onFormReady={handle => { api = handle; }} />);
  fireEvent.submit(view.container.querySelector('form')!);
  fireEvent.change(view.getByRole('textbox', { name: 'Confirm' }), { target: { value: 'new' } });
  expect(signal.aborted).toBe(true);
  await act(async () => { finish({ confirm: 'Old error' }); });
  expect(view.queryByText('Old error')).toBeNull();
  expect(submit).not.toHaveBeenCalled();
  let result!: boolean;
  await act(async () => {
    const pending = api.validateAsync();
    finish({});
    result = await pending;
  });
  expect(result).toBe(true);
});
