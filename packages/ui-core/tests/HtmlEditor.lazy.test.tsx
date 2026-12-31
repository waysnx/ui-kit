import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

const state = vi.hoisted(() => ({ attempts: 0 }));
vi.mock('../src/components/HtmlEditor/HtmlEditor', () => {
  state.attempts++;
  if (state.attempts === 1) throw new Error('Simulated chunk failure');
  return { HtmlEditor: ({ label }: { label: string }) => <div>{label}</div> };
});
import { HtmlEditor } from '../src/components/HtmlEditor';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('shows loading, reports a failed load and retries with a fresh lazy component', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(<HtmlEditor label="Document editor" />);
  expect(screen.getByRole('status').textContent).toContain('Loading');
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('Document editor')).toBeTruthy();
});
