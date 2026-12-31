import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';
import { parseFormConfig } from '../../ui-form-builder/src/parseFormConfig';

afterEach(cleanup);

it('validates matching fields at root and within nested objects and array rows', () => {
  const submit = vi.fn();
  const pair = {
    password: { type: 'string', title: 'Password' },
    confirm: { type: 'string', title: 'Confirm', 'x-match-with': 'password' },
  };
  const schema = { type: 'object' as const, properties: {
    ...pair, account: { type: 'object', properties: pair },
    rows: { type: 'array', items: { type: 'object', properties: pair } },
  } };
  const view = render(<DynamicForm schema={schema} onSubmit={submit} formData={{
    password: 'root', confirm: 'wrong',
    account: { password: 'nested', confirm: 'wrong' },
    rows: [{ password: 'row', confirm: 'wrong' }],
  }} />);
  fireEvent.submit(view.container.querySelector('form')!);
  expect(submit).not.toHaveBeenCalled();
  expect(view.getAllByRole('alert').filter(el => el.textContent === 'Values must match.')).toHaveLength(3);
});

it('rejects malformed match paths', () => {
  expect(parseFormConfig({ type: 'object', properties: {
    confirm: { type: 'string', 'x-match-with': 42 },
  } }, undefined)).toMatchObject({ error: expect.stringContaining('confirm.x-match-with') });
});

it('renders view mode without editable fields or submission actions', () => {
  const submit = vi.fn();
  const view = render(<DynamicForm mode="view" onSubmit={submit} schema={{
    type: 'object', properties: {
      status: { type: 'string', title: 'Status', enum: ['a'], 'x-enum-labels': ['Active'] },
      address: { type: 'object', properties: { city: { type: 'string', title: 'City' } } },
    },
  }} formData={{ status: 'a', address: { city: 'Pune' } }} />);
  expect(view.getByText('Active')).toBeTruthy();
  expect(view.getByText('Pune')).toBeTruthy();
  expect(view.queryByRole('textbox')).toBeNull();
  expect(view.queryByRole('button', { name: 'Submit' })).toBeNull();
  fireEvent.submit(view.container.querySelector('form')!);
  expect(submit).not.toHaveBeenCalled();
});
