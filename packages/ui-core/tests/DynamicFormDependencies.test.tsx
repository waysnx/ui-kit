import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormProps } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);
const schema = {
  type: 'object' as const,
  properties: {
    country: { type: 'string', title: 'Country' },
    city: { type: 'string', title: 'City', 'x-component': 'select',
      'x-xref-url': '/cities/{country}', 'x-xref-id-prop': 'id', 'x-xref-display-prop': 'name' },
    district: { type: 'string', title: 'District', 'x-depends-on': 'city',
      'x-xref-url': '/districts', 'x-xref-id-prop': 'id', 'x-xref-display-prop': 'name' },
  },
};

it('clears descendants and ignores stale xref responses when a parent changes', async () => {
  let finishOld!: (rows: any[]) => void;
  const fetchOptions = vi.fn((url: string) => {
    if (url === '/cities/India') return new Promise<any[]>(resolve => { finishOld = resolve; });
    return Promise.resolve([{ id: 'new', name: 'New city' }]);
  });
  const change = vi.fn();
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  render(<DynamicForm schema={schema} formData={{ country: 'India', city: 'old', district: 'd' }}
    fetchOptions={fetchOptions} onFieldChange={change} onFormReady={handle => { api = handle; }} />);
  await waitFor(() => expect(finishOld).toBeDefined());
  fireEvent.change(screen.getByRole('textbox', { name: 'Country' }), { target: { value: 'US' } });
  expect(api!.getData()).toEqual({ country: 'US', city: '', district: '' });
  expect(change.mock.calls.map(([name]) => name)).toEqual(['country', 'city', 'district']);
  await waitFor(() => expect(fetchOptions).toHaveBeenCalledWith('/cities/US'));
  act(() => finishOld([{ id: 'old', name: 'Old city' }]));
  expect(fetchOptions).not.toHaveBeenCalledWith('/districts?city=');
});
