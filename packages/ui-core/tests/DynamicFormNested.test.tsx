import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormProps } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);

it('renders nested objects, validates visible fields and submits nested values', () => {
  const schema = {
    type: 'object' as const,
    properties: {
      address: {
        type: 'object', title: 'Address', required: ['street'],
        properties: {
          street: { type: 'string', title: 'Street' },
          kind: { type: 'string', title: 'Kind' },
          code: { type: 'string', title: 'Delivery code', 'x-show-when': [{ name: 'kind', value: 'delivery' }] },
          details: { type: 'object', title: 'Details', properties: {
            count: { type: 'integer', title: 'Count' },
          } },
        },
      },
      note: { type: 'string', title: 'Note', 'x-show-when': [{ name: 'address.kind', value: 'delivery' }] },
    },
  };
  const submit = vi.fn();
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  const { container } = render(<DynamicForm schema={schema} onSubmit={submit} onFormReady={handle => { api = handle; }} />);
  expect(screen.queryByLabelText('Delivery code')).toBeNull();
  expect(screen.queryByRole('textbox', { name: 'Note' })).toBeNull();
  act(() => { expect(api!.validate()).toBe(false); });
  fireEvent.change(screen.getByRole('textbox', { name: /Street/ }), { target: { value: 'Main' } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Kind' }), { target: { value: 'delivery' } });
  expect(screen.getByRole('textbox', { name: 'Delivery code' })).toBeDefined();
  expect(screen.getByRole('textbox', { name: 'Note' })).toBeDefined();
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Count' }), { target: { value: '3' } });
  fireEvent.submit(container.querySelector('form')!);
  expect(submit).toHaveBeenCalledWith(expect.objectContaining({
    address: expect.objectContaining({ street: 'Main', kind: 'delivery', details: { count: 3 } }),
  }));
  act(() => api!.reset());
  expect(screen.queryByRole('textbox', { name: 'Note' })).toBeNull();
});
