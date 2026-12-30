import React, { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormProps } from '../../ui-form-builder/src/DynamicForm';
import { DEFAULT_LAYOUT_SETTINGS } from '../../ui-form-builder/src/types';

const schema = {
  type: 'object' as const,
  properties: { name: { type: 'string', title: 'Name' } },
  required: ['name'],
};
const layout = {
  settings: DEFAULT_LAYOUT_SETTINGS,
  rows: [{ cells: [{ settings: { fieldName: 'name', controlType: 'input' } }] }],
};

it('keeps the original form handle current through edits, record changes and reset', () => {
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  const ready = (handle: NonNullable<typeof api>) => { api ??= handle; };
  const change = vi.fn();
  const view = (name: string) => (
    <StrictMode>
      <DynamicForm schema={schema} formLayout={layout} formData={{ name }}
        onFormReady={ready} onFieldChange={change} />
    </StrictMode>
  );
  const { rerender } = render(view(''));
  expect(api!.validate()).toBe(false);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Alice' } });
  expect(api!.getData()).toEqual({ name: 'Alice' });
  expect(api!.validate()).toBe(true);
  expect(change).toHaveBeenCalledTimes(1);
  rerender(view('Bob'));
  expect(api!.getData()).toEqual({ name: 'Bob' });
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Carol' } });
  act(() => api!.reset());
  expect(api!.getData()).toEqual({ name: 'Bob' });
  expect(screen.getByRole('textbox')).toHaveProperty('value', 'Bob');
});
