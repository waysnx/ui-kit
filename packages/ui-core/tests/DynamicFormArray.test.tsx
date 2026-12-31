import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormProps } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);
const schema = {
  type: 'object' as const,
  properties: {
    contacts: {
      type: 'array', title: 'Contacts', minItems: 1, maxItems: 2,
      items: {
        type: 'object', required: ['name'],
        properties: {
          name: { type: 'string', title: 'Name' },
          details: { type: 'object', title: 'Details', properties: {
            age: { type: 'integer', title: 'Age' },
          } },
        },
      },
    },
  },
};

it('initializes minimum rows, validates children and submits formatted values', () => {
  const submit = vi.fn();
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  const { container } = render(<React.StrictMode><DynamicForm schema={schema} onSubmit={submit}
    onFormReady={handle => { api = handle; }} /></React.StrictMode>);
  expect(screen.getAllByRole('textbox', { name: 'Name' })).toHaveLength(1);
  act(() => { expect(api!.validate()).toBe(false); });
  expect(screen.getByRole('alert')).toBeDefined();
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'A' } });
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Age' }), { target: { value: '32' } });
  fireEvent.submit(container.querySelector('form')!);
  expect(submit).toHaveBeenCalledWith({ contacts: [{ name: 'A', details: { age: 32 } }] });
  fireEvent.click(screen.getByRole('button', { name: 'Add new Contacts' }));
  expect(screen.queryByRole('button', { name: 'Add new Contacts' })).toBeNull();
  act(() => api!.reset());
  expect(screen.getAllByRole('textbox', { name: 'Name' })).toHaveLength(1);
});

it('keeps the remaining row input mounted when an earlier row is removed', () => {
  const { container } = render(<DynamicForm schema={schema}
    formData={{ contacts: [{ name: 'A' }, { name: 'B' }] }} />);
  const rows = screen.getAllByRole('group', { name: /Contacts \d of 2/ });
  const second = within(rows[1]).getByRole('textbox', { name: 'Name' });
  second.focus();
  fireEvent.click(screen.getByRole('button', { name: 'Remove Contacts 1' }));
  expect(screen.getByRole('textbox', { name: 'Name' })).toBe(second);
  expect(document.activeElement).toBe(second);
  expect(container.querySelectorAll('.wx-form-array-fieldset')).toHaveLength(1);
});

it('validates externally supplied row counts without displaying phantom rows', () => {
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  render(<DynamicForm schema={schema} formData={{ contacts: [] }} onFormReady={handle => { api = handle; }} />);
  expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
  act(() => { expect(api!.validate()).toBe(false); });
  expect(screen.getByRole('alert').textContent).toContain('At least 1');
});
