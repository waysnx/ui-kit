import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);
const schema = { type: 'object' as const, properties: {
  name: { type: 'string', title: 'Name', readOnly: true },
  notes: { type: 'string', title: 'Notes', 'x-component': 'textarea' },
  status: { type: 'string', title: 'Status', enum: ['Open', 'Closed'] },
  score: { type: 'number', title: 'Score', minimum: 0, maximum: 10, 'x-component': 'slider' },
} };

it('prevents changes to schema and layout read-only fields', () => {
  const change = vi.fn();
  render(<DynamicForm schema={schema} formData={{ name: 'Ada', notes: 'Text', score: 4 }}
    formLayout={{ settings: {}, rows: [{ cells: [
      { settings: { fieldName: 'name', readonly: false } },
      { settings: { fieldName: 'notes', readonly: true } },
    ] }] }} onFieldChange={change} />);
  const name = screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement;
  const notes = screen.getByRole('textbox', { name: 'Notes' }) as HTMLTextAreaElement;
  expect(name.readOnly).toBe(true);
  expect(notes.readOnly).toBe(true);
  fireEvent.change(name, { target: { value: 'Other' } });
  fireEvent.change(notes, { target: { value: 'Other' } });
  expect(change).not.toHaveBeenCalled();
});

it('locks interactive controls in a read-only form', () => {
  const change = vi.fn();
  render(<DynamicForm schema={schema} isFormReadonly formData={{ name: 'Ada', notes: 'Text', status: 'Open', score: 4 }}
    onFieldChange={change} />);
  expect((screen.getByRole('textbox', { name: 'Notes' }) as HTMLTextAreaElement).readOnly).toBe(true);
  expect(screen.getByRole('combobox', { name: 'Status' }).getAttribute('aria-disabled')).toBe('true');
  const slider = screen.getByRole('slider', { name: 'Score' }) as HTMLInputElement;
  expect(slider.disabled).toBe(true);
  fireEvent.change(slider, { target: { value: '8' } });
  expect(change).not.toHaveBeenCalled();
});
