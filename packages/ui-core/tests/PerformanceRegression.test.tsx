import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { Input } from '../src/components/Input/Input';
import { HtmlEditor } from '../src/components/HtmlEditor';
import { useNodeParents } from '../../ui-visualization/src/hooks/useNodeParents';
import type { VisNode } from '../../ui-visualization/src/types';

afterEach(cleanup);

it('loads the public editor with its supplied value', async () => {
  render(<HtmlEditor label="Document" value="<p>Hello</p>" />);
  const editor = await screen.findByRole('textbox', { name: 'Document' });
  expect(editor.textContent).toContain('Hello');
});

it('loads the phone mask and preserves the input label and value', async () => {
  const onChange = vi.fn();
  render(<Input type="tel" label="Phone" mask="000-000" value="123456" onChange={onChange} />);
  await waitFor(() => expect(screen.getByLabelText('Phone')).toHaveProperty('value', '123-456'));
});

it('indexes parents once and updates the index when nodes change', () => {
  const nodes = [{ id: 'a' }, { id: 'b', parentId: 'a' }] as VisNode[];
  const { result, rerender } = renderHook(({ items }) => useNodeParents(items), { initialProps: { items: nodes } });
  const first = result.current;
  expect(first.has('a')).toBe(true);
  expect(first.has('b')).toBe(false);
  rerender({ items: nodes });
  expect(result.current).toBe(first);
  rerender({ items: [{ id: 'c' }, { id: 'd', parentId: 'c' }] as VisNode[] });
  expect([...result.current]).toEqual(['c']);
});
