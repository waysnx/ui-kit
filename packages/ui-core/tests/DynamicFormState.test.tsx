import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormApi } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);
const schema = { type: 'object' as const, properties: {
  name: { type: 'string', title: 'Name' },
  address: { type: 'object', title: 'Address', properties: {
    city: { type: 'string', title: 'City' },
    zip: { type: 'string', title: 'Zip' },
  } },
} };

it('tracks edits against the baseline, touches on blur and clears on reset', () => {
  let api!: DynamicFormApi;
  const changed = vi.fn();
  const view = render(<DynamicForm schema={schema} formData={{ name: 'A', address: { city: 'X', zip: '1' } }}
    onFormReady={handle => { api = handle; }} onStateChange={changed} />);
  const name = view.getByRole('textbox', { name: 'Name' });
  expect(api.getState()).toEqual({ isDirty: false, dirtyFields: {}, touchedFields: {} });
  fireEvent.change(name, { target: { value: 'B' } });
  expect(api.getState()).toMatchObject({ isDirty: true, dirtyFields: { name: true }, touchedFields: {} });
  fireEvent.blur(name);
  expect(api.getState().touchedFields).toEqual({ name: true });
  fireEvent.change(name, { target: { value: 'A' } });
  expect(api.getState().isDirty).toBe(false);
  const city = view.getByRole('textbox', { name: 'City' });
  fireEvent.change(city, { target: { value: 'Y' } });
  fireEvent.blur(city, { relatedTarget: view.getByRole('textbox', { name: 'Zip' }) });
  expect(api.getState().dirtyFields).toEqual({ address: true });
  expect(api.getState().touchedFields).toEqual({ name: true, 'address.city': true });
  act(() => api.reset());
  expect(api.getState()).toEqual({ isDirty: false, dirtyFields: {}, touchedFields: {} });
  expect(changed).toHaveBeenCalled();
});

it('establishes a new baseline when loading another record', () => {
  let api!: DynamicFormApi;
  const ready = (handle: DynamicFormApi) => { api = handle; };
  const view = render(<DynamicForm schema={schema} formData={{ name: 'A' }} onFormReady={ready} />);
  fireEvent.change(view.getByRole('textbox', { name: 'Name' }), { target: { value: 'B' } });
  view.rerender(<DynamicForm schema={schema} formData={{ name: 'C' }} onFormReady={ready} />);
  expect(api.getState()).toEqual({ isDirty: false, dirtyFields: {}, touchedFields: {} });
  fireEvent.change(view.getByRole('textbox', { name: 'Name' }), { target: { value: 'A' } });
  act(() => api.reset());
  expect(view.getByRole('textbox', { name: 'Name' }).getAttribute('value')).toBe('C');
});
