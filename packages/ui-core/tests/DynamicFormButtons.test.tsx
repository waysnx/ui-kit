import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';

afterEach(cleanup);

it('dispatches custom actions and uses native submit and reset behavior', () => {
  const onBtnClick = vi.fn();
  const onSubmit = vi.fn();
  const schema = {
    type: 'object' as const,
    required: ['name', 'preview'],
    properties: {
      name: { type: 'string', title: 'Name' },
      preview: { type: 'string', title: 'Preview', 'x-component': 'button', 'x-button-action': 'preview-record' },
      fallback: { type: 'string', title: 'Fallback', 'x-component': 'button' },
      save: { type: 'string', title: 'Save', 'x-component': 'button', 'x-button-type': 'submit' as const },
      reset: { type: 'string', title: 'Reset', 'x-component': 'button', 'x-button-type': 'reset' as const },
    },
  };
  const preview = vi.fn();
  render(<DynamicForm schema={schema} actions={{ 'preview-record': preview }} onBtnClick={onBtnClick} onSubmit={onSubmit} />);
  fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fallback' }));
  expect(preview).toHaveBeenCalledTimes(1);
  expect(preview).toHaveBeenCalledWith(expect.objectContaining({ name: '' }));
  expect(onBtnClick.mock.calls).toEqual([['fallback']]);
  expect(onSubmit).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ada' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onSubmit.mock.calls[0][0].name).toBe('Ada');
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(onBtnClick).toHaveBeenLastCalledWith('reset');
  expect(screen.getByRole('textbox', { name: 'Name' })).toHaveProperty('value', '');
});

it('uses layout button actions and respects disabled buttons', () => {
  const onBtnClick = vi.fn();
  render(<DynamicForm schema={{ type: 'object', properties: {
    run: { type: 'string', title: 'Run' },
    locked: { type: 'string', title: 'Locked' },
  } }} formLayout={{ settings: {}, rows: [{ cells: [
    { settings: { fieldName: 'run', controlType: 'button', 'x-button-action': 'run-task' } },
    { settings: { fieldName: 'locked', controlType: 'button', disabled: true } },
  ] }] }} onBtnClick={onBtnClick} actions={{ 'run-task': () => onBtnClick('run-task') }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Locked' }));
  fireEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(onBtnClick.mock.calls).toEqual([['run-task']]);
});

it('disables unknown actions and reports rejected actions without submitting', async () => {
  const submit = vi.fn();
  const action = vi.fn(async () => { throw new Error('failed'); });
  render(<DynamicForm schema={{ type: 'object', properties: {
    missing: { type: 'string', title: 'Missing', 'x-component': 'button', 'x-button-action': 'missing' },
    run: { type: 'string', title: 'Run', 'x-component': 'button', 'x-button-action': 'run' },
  } }} actions={{ run: action }} onSubmit={submit} />);
  expect((screen.getByRole('button', { name: 'Missing' }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByText('Action unavailable: missing')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Run' }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Unable to complete action'));
  expect(action).toHaveBeenCalledTimes(1);
  expect(submit).not.toHaveBeenCalled();
});
