import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);
const schema = { type: 'object' as const, properties: { name: { type: 'string', title: 'Name' } } };

it('reports malformed schema and recovers when corrected', () => {
  const { rerender } = render(<DynamicForm schema="{broken" />);
  expect(screen.getByRole('alert').textContent).toContain('schema JSON');
  rerender(<DynamicForm schema={schema} />);
  expect(screen.getByRole('textbox', { name: 'Name' })).toBeTruthy();
});

it('reports malformed and structurally invalid layouts', () => {
  const { rerender } = render(<DynamicForm schema={schema} formLayout="{broken" />);
  expect(screen.getByRole('alert').textContent).toContain('layout JSON');
  rerender(<DynamicForm schema={schema} formLayout={'{"rows":[{"cells":[{}]}]}'} />);
  expect(screen.getByRole('alert').textContent).toContain('Invalid form layout');
  rerender(<DynamicForm schema={'{"type":"object","properties":null}'} />);
  expect(screen.getByRole('alert').textContent).toContain('Invalid form schema');
});

it('reports invalid JSON returned by a custom loader', async () => {
  const loadFormLayout = async () => ({ schema: '{broken' });
  render(<DynamicForm formLayoutId="invalid" loadFormLayout={loadFormLayout} />);
  expect((await screen.findByRole('alert')).textContent).toContain('schema JSON');
});

it('rejects malformed nested schemas and condition definitions', () => {
  const { rerender } = render(<DynamicForm schema={'{"type":"object","properties":{"address":{"type":"object","properties":{"street":null}}}}'} />);
  expect(screen.getByRole('alert').textContent).toContain('Invalid form schema');
  rerender(<DynamicForm schema={'{"type":"object","properties":{"name":{"type":"string","x-show-when":[null]}}}'} />);
  expect(screen.getByRole('alert').textContent).toContain('Invalid form schema');
  rerender(<DynamicForm schema={'{"type":"object","properties":{"tags":{"type":"array","items":null}}}'} />);
  expect(screen.getByRole('alert').textContent).toContain('Invalid form schema');
});

it('rejects malformed dependency declarations before rendering', () => {
  const { rerender } = render(<DynamicForm schema={
    '{"type":"object","properties":{"city":{"type":"string","x-depends-on":42}}}'
  } />);
  expect(screen.getByRole('alert').textContent).toContain('city');
  rerender(<DynamicForm schema={
    '{"type":"object","properties":{"city":{"type":"string","x-depends-on":["country",null]}}}'
  } />);
  expect(screen.getByRole('alert').textContent).toContain('city');
  rerender(<DynamicForm schema={schema} />);
  expect(screen.getByRole('textbox', { name: 'Name' })).toBeTruthy();
});
