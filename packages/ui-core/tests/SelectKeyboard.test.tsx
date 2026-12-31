import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Select } from '../src/components/Select/Select';

afterEach(cleanup);
const options = [{ label: 'Apple', value: 'a' }, { label: 'Banana', value: 'b' }];

it('navigates search results by keyboard and returns focus on selection', () => {
  const change = vi.fn();
  render(<Select label="Fruit" options={options} searchable onChange={change} />);
  const trigger = screen.getByRole('combobox', { name: 'Fruit' });
  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  const search = screen.getByRole('textbox');
  fireEvent.change(search, { target: { value: 'ban' } });
  expect(search.getAttribute('aria-activedescendant')).toBe(screen.getByRole('option', { name: 'Banana' }).id);
  fireEvent.keyDown(search, { key: 'Enter' });
  expect(change).toHaveBeenCalledWith('b');
  expect(document.activeElement).toBe(trigger);
});

it('closes a searchable dropdown with Escape and restores focus', () => {
  render(<Select label="Fruit" options={options} searchable />);
  const trigger = screen.getByRole('combobox', { name: 'Fruit' });
  fireEvent.keyDown(trigger, { key: 'Enter' });
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(document.activeElement).toBe(trigger);
});
