import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';
import { DEFAULT_LAYOUT_SETTINGS } from '../../ui-form-builder/src/types';
import { formatFormData, pickerDate, isValidDateValue } from '../../ui-form-builder/src/valueFormatting';

afterEach(cleanup);

it('serializes picker values and preserves arrays and numeric values', () => {
  const date = new Date(2026, 11, 30, 14, 5, 9);
  const schema = { type: 'object' as const, properties: {
    day: { type: 'string', format: 'date' },
    stamp: { type: 'string', format: 'date-time' },
    time: { type: 'string', format: 'time' },
    range: { type: 'array', 'x-component': 'date-range-picker' },
    items: { type: 'array' },
    amount: { type: 'number' },
    active: { type: 'boolean' },
  } };
  expect(formatFormData({ day: date, stamp: date, time: date, range: [date, null],
    items: [false, true, '', null, 0], amount: '12.5', active: false }, schema)).toEqual({
    day: '2026-12-30', stamp: date.toISOString(), time: '14:05:09',
    range: ['2026-12-30', null], items: [false, true, '', null, 0], amount: 12.5, active: false,
  });
  expect(pickerDate('2026-12-30')?.getDate()).toBe(30);
  expect(pickerDate('14:05:09')?.getHours()).toBe(14);
  expect(pickerDate('2026-02-30')).toBeNull();
  expect(pickerDate('25:00')).toBeNull();
});

it('submits numeric inputs as numbers', () => {
  const submit = vi.fn();
  const { container } = render(<DynamicForm
    schema={{ type: 'object', properties: { amount: { type: 'number', title: 'Amount' } } }}
    formLayout={{ settings: DEFAULT_LAYOUT_SETTINGS, rows: [{ cells: [{ settings: { fieldName: 'amount' } }] }] }}
    onSubmit={submit} />);
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Amount' }), { target: { value: '12.5' } });
  fireEvent.submit(container.querySelector('form')!);
  expect(submit).toHaveBeenCalledWith({ amount: 12.5 });
});

it('preserves zero, empty values, string IDs and invalid numeric input', () => {
  const schema = { type: 'object' as const, properties: {
    zero: { type: 'number' }, active: { type: 'boolean' }, id: { type: 'string' },
    empty: { type: 'number' }, invalid: { type: 'number' }, day: { type: 'string', format: 'date' },
  } };
  const day = new Date(2026, 11, 31, 12);
  expect(formatFormData({ zero: '0', active: false, id: '007', empty: '', invalid: 'abc', day }, schema))
    .toEqual({ zero: 0, active: false, id: '007', empty: '', invalid: 'abc', day: '2026-12-31' });
});

it('blocks invalid numeric values from submission', () => {
  const submit = vi.fn();
  const { container } = render(<DynamicForm schema={{ type: 'object', properties: {
    amount: { type: 'number', title: 'Amount' },
  } }} formData={{ amount: 'abc' }} onSubmit={submit} />);
  fireEvent.submit(container.querySelector('form')!);
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByRole('alert').textContent).toContain('Enter a valid number.');
});

it('rejects invalid stored dates and times before submission', () => {
  expect(isValidDateValue('2026-02-30', 'date')).toBe(false);
  expect(isValidDateValue('2028-02-29', 'date')).toBe(true);
  expect(isValidDateValue('2026-02-30T12:30:00Z', 'date-time')).toBe(false);
  expect(isValidDateValue('2026-12-31T12:30:00Z', 'date-time')).toBe(true);
  expect(isValidDateValue('25:00', 'time')).toBe(false);
  expect(isValidDateValue('14:05:09', 'time')).toBe(true);
  const submit = vi.fn();
  const { container } = render(<DynamicForm schema={{ type: 'object', properties: {
    day: { type: 'string', title: 'Day', format: 'date' },
  } }} formData={{ day: '2026-02-30' }} onSubmit={submit} />);
  fireEvent.submit(container.querySelector('form')!);
  expect(submit).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')?.textContent).toContain('valid date');
});
