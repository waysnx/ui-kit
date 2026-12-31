import React, { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormProps } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);
const schema = {
  type: 'object' as const,
  properties: {
    first: { type: 'string', title: 'First' },
    last: { type: 'string', title: 'Last' },
  },
  required: ['first'],
};

it('emits one callback per edit in StrictMode with the latest complete data', () => {
  const change = vi.fn();
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  const view = (record: string) => (
    <StrictMode>
      <DynamicForm schema={schema} formData={{ first: record, last: '' }}
        onFieldChange={change} onFormReady={handle => { api = handle; }} />
    </StrictMode>
  );
  const { rerender } = render(view(''));
  expect(change).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole('textbox', { name: 'First' }), { target: { value: 'Ada' } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Last' }), { target: { value: 'Lovelace' } });
  expect(change.mock.calls).toEqual([
    ['first', 'Ada', { first: 'Ada', last: '' }],
    ['last', 'Lovelace', { first: 'Ada', last: 'Lovelace' }],
  ]);
  act(() => { api!.validate(); api!.reset(); });
  rerender(view('Grace'));
  expect(change).toHaveBeenCalledTimes(2);
  fireEvent.change(screen.getByRole('textbox', { name: 'First' }), { target: { value: 'Grace B' } });
  expect(change).toHaveBeenCalledTimes(3);
  expect(change).toHaveBeenLastCalledWith('first', 'Grace B', { first: 'Grace B', last: '' });
});
