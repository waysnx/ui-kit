import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';
import { DEFAULT_LAYOUT_SETTINGS } from '../../ui-form-builder/src/types';

afterEach(cleanup);

const schema = {
  type: 'object' as const,
  properties: {
    name: { type: 'string', title: 'Name' },
    enabled: { type: 'boolean', title: 'Enabled' },
  },
  required: ['name'],
};

it('renders and submits a schema without a layout', () => {
  const submit = vi.fn();
  render(<DynamicForm schema={JSON.stringify(schema)} onSubmit={submit} showErrorSummary />);
  const name = screen.getByRole('textbox', { name: 'Name' });
  expect(screen.getByText('Enabled')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
  fireEvent.change(name, { target: { value: 'Alice' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  expect(submit).toHaveBeenCalledWith({ name: 'Alice', enabled: false });
});

it('honors an explicit layout, including an empty one', () => {
  const { rerender } = render(<DynamicForm schema={schema} formLayout={{
    settings: DEFAULT_LAYOUT_SETTINGS, rows: [{ cells: [{ settings: { fieldName: 'name' } }] }],
  }} />);
  expect(screen.getByRole('textbox', { name: 'Name' })).toBeTruthy();
  expect(screen.queryByText('Enabled')).toBeNull();
  rerender(<DynamicForm schema={schema} formLayout={{ settings: DEFAULT_LAYOUT_SETTINGS, rows: [] }} />);
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Submit' })).toBeNull();
});
