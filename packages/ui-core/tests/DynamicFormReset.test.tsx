import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormProps } from '../../ui-form-builder/src/DynamicForm';
import { DEFAULT_LAYOUT_SETTINGS } from '../../ui-form-builder/src/types';

const schema = {
  type: 'object' as const,
  properties: { name: { type: 'string', title: 'Name', minLength: 3 } },
  required: ['name'],
};
const layout = {
  settings: DEFAULT_LAYOUT_SETTINGS,
  rows: [{ cells: [{ settings: { fieldName: 'name', controlType: 'input' } }] }],
};

it('clears errors and restores the latest record on reset and record replacement', () => {
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  const change = vi.fn();
  const view = (name: string) => <DynamicForm schema={schema} formLayout={layout}
    formData={{ name }} onFieldChange={change} onFormReady={handle => { api ??= handle; }} />;
  const { rerender } = render(view('Alice'));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'A' } });
  fireEvent.blur(screen.getByRole('textbox'));
  expect(screen.getByRole('alert')).toBeTruthy();
  act(() => api!.reset());
  expect(screen.getByRole('textbox')).toHaveProperty('value', 'Alice');
  expect(screen.queryByRole('alert')).toBeNull();

  fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
  act(() => { expect(api!.validate()).toBe(false); });
  expect(screen.getByRole('alert')).toBeTruthy();
  rerender(view('Bob'));
  expect(api!.getData()).toEqual({ name: 'Bob' });
  expect(screen.getByRole('textbox')).toHaveProperty('value', 'Bob');
  expect(screen.queryByRole('alert')).toBeNull();
  act(() => api!.reset());
  expect(api!.getData()).toEqual({ name: 'Bob' });
  expect(change).toHaveBeenCalledTimes(2);
});
