import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';
import { parseFormConfig } from '../../ui-form-builder/src/parseFormConfig';

afterEach(cleanup);

it('reports the path of invalid rules and unsupported schema versions', () => {
  const base = { type: 'object', properties: { name: { type: 'string' } } };
  expect(parseFormConfig({ ...base, 'x-schema-version': '2' }, undefined)).toMatchObject({
    error: expect.stringContaining('x-schema-version'),
  });
  expect(parseFormConfig({ ...base, properties: { name: { type: 'string', pattern: '[' } } }, undefined))
    .toMatchObject({ error: expect.stringContaining('name.pattern') });
  expect(parseFormConfig({ ...base, properties: { name: { type: 'string', minLength: 5, maxLength: 2 } } }, undefined))
    .toMatchObject({ error: expect.stringContaining('name.maxLength') });
  expect(parseFormConfig({ ...base, properties: { name: { type: 'string', 'x-show-when': [
    { name: 'other', operator: 'unknown' },
  ] } } }, undefined)).toMatchObject({ error: expect.stringContaining('name.x-show-when.0') });
});

it('warns about unknown components while accepting registered and unversioned schemas', () => {
  const schema = { type: 'object' as const, properties: {
    name: { type: 'string', title: 'Name', 'x-component': 'custom' },
  } };
  const warning = vi.fn();
  const view = render(<DynamicForm schema={schema} onSchemaWarning={warning} />);
  expect(warning).toHaveBeenCalledWith(expect.objectContaining({ path: 'name.x-component', severity: 'warning' }));
  warning.mockClear();
  view.rerender(<DynamicForm schema={schema} onSchemaWarning={warning}
    renderers={{ custom: ({ label }) => <input aria-label={label} /> }} />);
  expect(warning).not.toHaveBeenCalled();
  expect(view.getByRole('textbox', { name: 'Name' })).toBeTruthy();
  expect(parseFormConfig({ ...schema, 'x-schema-version': '1' }, undefined)).toHaveProperty('schema');
});

it('rejects invalid layout button definitions before rendering', () => {
  expect(parseFormConfig({ type: 'object', properties: {} }, {
    rows: [], settings: { buttons: 'submit' },
  })).toMatchObject({ error: expect.stringContaining('Invalid form layout') });
});
