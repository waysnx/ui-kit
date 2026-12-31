import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DynamicForm, type DynamicFormProps } from '../../ui-form-builder/src/DynamicForm';
import { DEFAULT_LAYOUT_SETTINGS } from '../../ui-form-builder/src/types';
import { validateRequired } from '../src/utils/validation';

it('treats whitespace as empty in both shared and form validation', () => {
  expect(validateRequired('   ').isValid).toBe(false);
  expect(validateRequired(0).isValid).toBe(true);
  expect(validateRequired(false).isValid).toBe(true);
  const submit = vi.fn();
  const { container } = render(<DynamicForm schema={{
    type: 'object', properties: { name: { type: 'string', title: 'Name' } }, required: ['name'],
  }} formData={{ name: '   ' }} onSubmit={submit} />);
  fireEvent.submit(container.querySelector('form')!);
  expect(submit).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')).toBeTruthy();
});

it('uses the same rules for blur, API validation and submission', () => {
  const submit = vi.fn();
  let api: Parameters<NonNullable<DynamicFormProps['onFormReady']>>[0] | undefined;
  const schema = {
    type: 'object' as const,
    properties: {
      code: { type: 'string', title: 'Code', minLength: 3, pattern: '^[A-Z]+$' },
      email: { type: 'string', title: 'Email', format: 'email' },
      hidden: { type: 'string', title: 'Hidden' },
    },
    required: ['code', 'email', 'hidden'],
  };
  const layout = {
    settings: DEFAULT_LAYOUT_SETTINGS,
    rows: [{ cells: ['code', 'email', 'hidden'].map(fieldName => ({
      settings: { fieldName, ...(fieldName === 'hidden' ? { controlType: 'hidden' } : {}) },
    })) }],
  };
  const { container } = render(<DynamicForm schema={schema} formLayout={layout}
    showErrorSummary onSubmit={submit} onFormReady={handle => { api = handle; }} />);
  const code = screen.getByRole('textbox', { name: 'Code' });
  const email = screen.getByRole('textbox', { name: 'Email' });
  fireEvent.change(code, { target: { value: 'A' } });
  fireEvent.blur(code);
  expect(screen.getAllByRole('alert').some(el => el.textContent?.includes('3'))).toBe(true);
  act(() => { expect(api!.validate()).toBe(false); });
  fireEvent.submit(container.querySelector('form')!);
  expect(submit).not.toHaveBeenCalled();
  expect(container.querySelector('.wx-df-form-errors')?.textContent).toContain('Code');
  expect(container.querySelector('.wx-df-form-errors')?.textContent).not.toContain('Hidden');
  fireEvent.change(code, { target: { value: 'ABC' } });
  fireEvent.change(email, { target: { value: 'user@example.com' } });
  act(() => { expect(api!.validate()).toBe(true); });
  fireEvent.submit(container.querySelector('form')!);
  expect(submit).toHaveBeenCalledTimes(1);
  expect(submit.mock.calls[0][0]).toMatchObject({ code: 'ABC', email: 'user@example.com' });
});
