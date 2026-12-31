import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormProps } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);

it('preserves edits across equivalent nested records and resets to the latest baseline', () => {
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  const schema = { type: 'object' as const, properties: {
    address: { type: 'object', properties: { city: { type: 'string', title: 'City' } } },
  } };
  const view = (city: string) => <DynamicForm schema={schema} formData={{ address: { city } }}
    onFormReady={handle => { api = handle; }} />;
  const { rerender } = render(view('A'));
  fireEvent.change(screen.getByRole('textbox', { name: 'City' }), { target: { value: 'Edited' } });
  rerender(view('A'));
  expect(api!.getData()).toEqual({ address: { city: 'Edited' } });
  rerender(view('B'));
  act(() => api!.reset());
  expect(api!.getData()).toEqual({ address: { city: 'B' } });
});

it('focuses the invalid nested field and associates its error with the control', () => {
  const { container } = render(<DynamicForm schema={{ type: 'object', properties: {
    address: { type: 'object', required: ['city'], properties: {
      city: { type: 'string', title: 'City', description: 'Enter a city' },
    } },
  } }} />);
  fireEvent.submit(container.querySelector('form')!);
  const city = screen.getByRole('textbox', { name: 'City' });
  expect(document.activeElement).toBe(city);
  const ids = city.getAttribute('aria-describedby')?.split(' ') || [];
  expect(ids.some(id => document.getElementById(id)?.textContent === 'Enter a city')).toBe(true);
  expect(ids.some(id => document.getElementById(id)?.textContent?.length)).toBe(true);
});

it('keeps row validation associated with the moved row', () => {
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  const submit = vi.fn();
  render(<DynamicForm schema={{ type: 'object', properties: {
    rows: { type: 'array', title: 'Rows', 'x-can-reorder': true, items: {
      type: 'object', required: ['name'], properties: { name: { type: 'string', title: 'Name' } },
    } },
  } }} formData={{ rows: [{ name: '' }, { name: 'B' }] }} onSubmit={submit}
    onFormReady={handle => { api = handle; }} />);
  act(() => { expect(api!.validate()).toBe(false); });
  fireEvent.click(screen.getByRole('button', { name: 'Move Rows 1 down' }));
  expect(api!.getData()).toEqual({ rows: [{ name: 'B' }, { name: '' }] });
  const rows = screen.getAllByRole('group', { name: /Rows \d of 2/ });
  expect(within(rows[1]).getByRole('alert')).toBeDefined();
  fireEvent.change(within(rows[1]).getByRole('textbox', { name: 'Name' }), { target: { value: 'A' } });
  act(() => { expect(api!.validate()).toBe(true); });
});

it('applies the mobile span from the layout before the schema', () => {
  const { container } = render(<DynamicForm schema={{ type: 'object', properties: {
    name: { type: 'string', 'x-col-size-sm': 12 },
  } }} formLayout={{ settings: {}, rows: [{ cells: [
    { settings: { fieldName: 'name', 'x-col-size-sm': 6 } },
  ] }] }} />);
  const column = container.querySelector<HTMLElement>('.wx-df-col')!;
  expect(column.style.getPropertyValue('--wx-df-mobile-span')).toBe('6');
});
