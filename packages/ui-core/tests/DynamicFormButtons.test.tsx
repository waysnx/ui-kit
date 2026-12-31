import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
  render(<DynamicForm schema={schema} onBtnClick={onBtnClick} onSubmit={onSubmit} />);
  fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fallback' }));
  expect(onBtnClick.mock.calls).toEqual([['preview-record'], ['fallback']]);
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
  ] }] }} onBtnClick={onBtnClick} />);
  fireEvent.click(screen.getByRole('button', { name: 'Locked' }));
  fireEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(onBtnClick.mock.calls).toEqual([['run-task']]);
});
