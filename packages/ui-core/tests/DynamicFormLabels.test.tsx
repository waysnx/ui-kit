import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);

it('links visible labels to unique controls and retains names for hidden labels', () => {
  const schema = { type: 'object' as const, properties: {
    name: { type: 'string', title: 'Name' },
    secret: { type: 'string', title: 'Reference', 'x-show-label': false },
    status: { type: 'string', title: 'Status', enum: ['Active', 'Inactive'] },
  }, required: ['name'] };
  render(<><DynamicForm schema={schema} /><DynamicForm schema={schema} /></>);
  const labels = screen.getAllByText('Name');
  expect((labels[0] as HTMLLabelElement).control).toBe(screen.getAllByRole('textbox', { name: 'Name' })[0]);
  expect((labels[1] as HTMLLabelElement).control).toBe(screen.getAllByRole('textbox', { name: 'Name' })[1]);
  expect(labels[0].getAttribute('for')).not.toBe(labels[1].getAttribute('for'));
  expect(screen.queryByText('Reference')).toBeNull();
  expect(screen.getAllByRole('textbox', { name: 'Reference' })).toHaveLength(2);
  expect(screen.getAllByRole('combobox', { name: 'Status' })).toHaveLength(2);
});

it('uses translated nested labels for the visible label and accessible name', () => {
  render(<DynamicForm schema={{ type: 'object', properties: {
    address: { type: 'object', properties: { street: { type: 'string', title: 'Street' } } },
  } }} translations={{ 'address.street': { label: 'Calle' } }} />);
  const label = screen.getByText('Calle') as HTMLLabelElement;
  expect(label.control).toBe(screen.getByRole('textbox', { name: 'Calle' }));
});

it('preserves an explicit accessible name for a select', () => {
  render(<DynamicForm schema={{ type: 'object', properties: {
    status: { type: 'string', title: 'Status', enum: ['Active'], 'x-aria-label': 'Account status' },
  } }} />);
  expect(screen.getByRole('combobox', { name: 'Account status' })).toBeDefined();
});
