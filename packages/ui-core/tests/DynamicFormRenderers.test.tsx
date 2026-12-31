import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';
import type { CustomFieldProps, FieldRendererRegistry } from '../../ui-form-builder/src/types';

afterEach(cleanup);

function CustomText({ path, value, onChange, disabled, label }: CustomFieldProps) {
  return <input aria-label={label} data-path={path} value={String(value ?? '')}
    disabled={disabled} onChange={event => onChange(event.target.value)} />;
}
const renderers: FieldRendererRegistry = { 'custom-text': CustomText };
const schema = { type: 'object' as const, properties: {
  name: { type: 'string', title: 'Name', 'x-component': 'custom-text' },
  address: { type: 'object', properties: {
    city: { type: 'string', title: 'City', 'x-component': 'custom-text' },
  } },
  rows: { type: 'array', items: { type: 'object', properties: {
    code: { type: 'string', title: 'Code', 'x-component': 'custom-text' },
  } } },
  locked: { type: 'string', title: 'Locked', readOnly: true, 'x-component': 'custom-text' },
} };

it('renders registered fields at root, nested and array paths and respects read-only', () => {
  let api!: import('../../ui-form-builder/src/DynamicForm').DynamicFormApi;
  const view = render(<DynamicForm schema={schema} renderers={renderers}
    formData={{ name: 'A', address: { city: 'X' }, rows: [{ code: '1' }], locked: 'L' }}
    onFormReady={handle => { api = handle; }} />);
  const city = view.getByRole('textbox', { name: 'City' });
  expect(city.getAttribute('data-path')).toBe('address.city');
  expect(view.getByRole('textbox', { name: 'Code' }).getAttribute('data-path')).toBe('rows.0.code');
  fireEvent.change(view.getByRole('textbox', { name: 'Name' }), { target: { value: 'B' } });
  fireEvent.change(city, { target: { value: 'Y' } });
  expect(api.getData()).toMatchObject({ name: 'B', address: { city: 'Y' } });
  expect((view.getByRole('textbox', { name: 'Locked' }) as HTMLInputElement).disabled).toBe(true);
});

it('allows explicitly overriding a built-in renderer', () => {
  const view = render(<DynamicForm schema={{ type: 'object', properties: {
    name: { type: 'string', title: 'Name', 'x-component': 'textarea' },
  } }} renderers={{ textarea: CustomText }} />);
  expect(view.getByRole('textbox', { name: 'Name' }).tagName).toBe('INPUT');
});
