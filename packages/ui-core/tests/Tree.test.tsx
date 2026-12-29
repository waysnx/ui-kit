import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Tree, type TreeNode } from '../src/components/Tree';
import { resolveField } from '../../ui-form-builder/src/DynamicField';

afterEach(cleanup);
const data: TreeNode[] = [{ value: 0, name: 'Root', options: [
  { value: 1, name: 'Group', options: [
    { value: 2, name: 'A' }, { value: '2', name: 'B' },
    { value: 3, name: 'Locked', disabled: true },
  ] },
] }];
const box = (name: string) => screen.getByRole('checkbox', { name }) as HTMLInputElement;

it('aggregates multiple levels without changing disabled children or input data', () => {
  const change = vi.fn();
  render(<Tree data={data} onChange={change} />);
  fireEvent.click(box('Root'));
  expect(box('B').checked).toBe(true);
  expect(box('Locked').checked).toBe(false);
  fireEvent.click(box('A'));
  expect(box('Root').indeterminate).toBe(true);
  expect(box('Group').indeterminate).toBe(true);
  expect(box('B').checked).toBe(true);
  expect(change.mock.calls[1][0][0].checked).toBe(false);
  expect(data[0].checked).toBeUndefined();
  fireEvent.click(box('A'));
  expect(box('Root').checked).toBe(true);
  fireEvent.click(box('Root'));
  expect(box('A').checked).toBe(false);
});

it('uses external values and replaces the data without remounting', () => {
  const change = vi.fn();
  const { rerender } = render(<Tree data={[]} />);
  rerender(<Tree data={data} value={[2]} onValueChange={change} />);
  fireEvent.click(box('B'));
  expect(change).toHaveBeenCalledWith([0, 1, 2, '2']);
  expect(box('B').checked).toBe(false);
  rerender(<Tree data={data} value={[]} />);
  expect(box('A').checked).toBe(false);
  rerender(<Tree data={[{ name: 'Replacement', value: 0, checked: true }]} />);
  expect(box('Replacement').checked).toBe(true);
  expect(screen.queryByText('A')).toBeNull();
});

it('supports independent checks and separate instances', () => {
  render(<><Tree data={data} /><Tree data={data} cascadeSelection={false} /></>);
  const [first, second] = screen.getAllByRole('tree');
  fireEvent.click(within(second).getByText('Root'));
  expect((within(first).getByRole('checkbox', { name: 'Root' }) as HTMLInputElement).checked).toBe(false);
  expect((within(second).getByRole('checkbox', { name: 'A' }) as HTMLInputElement).checked).toBe(false);
});

it('separates node, action and checkbox events', () => {
  const click = vi.fn(), action = vi.fn(), change = vi.fn();
  render(<Tree data={data} actions={[{ name: 'edit', label: 'Edit' }]} onAction={action}
    onNodeClick={click} onChange={change} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit A' }));
  expect(action).toHaveBeenCalledWith(expect.objectContaining({ action: 'edit', path: [0, 1, 2] }));
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(box('A'));
  expect(click).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('A'));
  expect(click).toHaveBeenCalledWith(expect.objectContaining({ level: 2, parent: data[0].options![0] }));
});

it('preserves hidden checks and expansion during search', () => {
  render(<Tree data={data} searchable defaultExpandAll={false} defaultValue={['2']} />);
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'a' } });
  fireEvent.click(box('A'));
  expect(box('Root').checked).toBe(true);
  fireEvent.change(search, { target: { value: '' } });
  expect(screen.queryByText('A')).toBeNull();
});

it('prevents read-only edits while allowing expansion', () => {
  const onChange = vi.fn();
  render(<Tree data={data} readOnly onChange={onChange} />);
  fireEvent.click(screen.getByText('A'));
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: /Root/ }));
  expect(screen.queryByText('A')).toBeNull();
});

it('supports controlled expansion and multiple selection without checkboxes', () => {
  const expand = vi.fn(), change = vi.fn();
  render(<Tree data={data} selectionMode="multiple" defaultValue={[1]} expandedKeys={[0]}
    onExpandChange={expand} onValueChange={change} />);
  fireEvent.click(screen.getByRole('button', { name: /Group/ }));
  expect(expand).toHaveBeenCalledWith([0, 1], expect.anything());
  expect(screen.queryByText('A')).toBeNull();
  fireEvent.click(screen.getByText('Root'));
  expect(change).toHaveBeenCalledWith([0, 1]);
  expect(screen.queryByRole('checkbox')).toBeNull();
});

it('loads an empty placeholder once across repeated expansion and selects the result', async () => {
  let finish!: (items: TreeNode[]) => void;
  const load = vi.fn(() => new Promise<TreeNode[]>(resolve => { finish = resolve; }));
  const change = vi.fn();
  const lazy = [{ name: 'Departments', value: 10, hasChildren: true, options: [] }];
  render(<Tree data={lazy} loadChildren={load} returnOnlyLeaves onValueChange={change} />);
  const toggle = () => fireEvent.click(screen.getByRole('button'));
  expect(load).not.toHaveBeenCalled();
  toggle();
  toggle();
  toggle();
  expect(load).toHaveBeenCalledTimes(1);
  finish([{ name: 'Sales', value: 11 }]);
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Sales' }));
  expect(change).toHaveBeenCalledWith([11]);
  toggle();
  expect(screen.queryByText('Sales')).toBeNull();
  toggle();
  expect(box('Sales').checked).toBe(true);
  expect(load).toHaveBeenCalledTimes(1);
  expect(lazy[0].options).toEqual([]);
});

it('treats a completed empty response as a leaf and preserves other unloaded branches', async () => {
  const load = vi.fn().mockResolvedValue([]);
  const lazy = [1, 2].map(value => ({ name: 'Branch ' + value, value, hasChildren: true, options: [] }));
  render(<Tree data={lazy} loadChildren={load} />);
  fireEvent.click(screen.getByRole('button', { name: /Branch 1/ }));
  await waitFor(() => expect(screen.queryByRole('button', { name: /Branch 1/ })).toBeNull());
  expect(screen.getByRole('treeitem', { name: 'Branch 1' }).hasAttribute('aria-expanded')).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: /Branch 2/ }));
  await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
  expect(load).toHaveBeenCalledTimes(2);
});

it.each([{ options: undefined }, { options: [] }])('retries and ignores stale responses with options %j', async ({ options }) => {
  let finish!: (items: TreeNode[]) => void;
  const load = vi.fn().mockRejectedValueOnce(new Error()).mockImplementationOnce(() =>
    new Promise<TreeNode[]>(resolve => { finish = resolve; }));
  const lazy = [{ name: 'Remote', value: 10, hasChildren: true, options }];
  const { rerender } = render(<Tree data={lazy} loadChildren={load} />);
  expect(load).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button'));
  fireEvent.click(await screen.findByRole('button', { name: /retry/i }));
  await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  rerender(<Tree data={[{ ...lazy[0], name: 'New' }]} loadChildren={async () => data[0].options!} />);
  finish([{ name: 'Stale', value: 5 }]);
  expect(await screen.findByText('Group')).toBeTruthy();
  expect(screen.queryByText('Stale')).toBeNull();
});

it('keeps form node output compatible and supports typed leaf values and reset', () => {
  const change = vi.fn();
  const field = (value: unknown, ids = false) => resolveField('items', {
    type: 'array', 'x-component': 'tree', 'x-data': data,
    'x-tree-config': ids ? { valueMode: 'leaves' } : undefined,
  }, value, change, true).component;
  const { rerender } = render(<>{field([])}</>);
  fireEvent.click(box('A'));
  expect(change.mock.calls[0][0][0].name).toBe('Root');
  rerender(<>{field([2], true)}</>);
  fireEvent.click(box('B'));
  expect(change).toHaveBeenLastCalledWith([2, '2']);
  rerender(<>{field([], true)}</>);
  expect(box('A').checked).toBe(false);
});

it('loads an empty branch through the form field and emits typed IDs', async () => {
  const change = vi.fn();
  const loadChildren = vi.fn().mockResolvedValue([{ name: 'Sales', value: '10' }]);
  const field = resolveField('items', {
    type: 'array', 'x-component': 'tree',
    'x-data': [{ name: 'Departments', value: 10, hasChildren: true, options: [] }],
    'x-tree-config': { valueMode: 'ids', loadChildren },
  }, [], change, true).component;
  render(<>{field}</>);
  fireEvent.click(screen.getByRole('button'));
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Sales' }));
  expect(change).toHaveBeenCalledWith([10, '10']);
});

it('moves focus between visible items and collapses the focused branch', () => {
  render(<Tree data={data} />);
  const root = screen.getByRole('treeitem', { name: 'Root' });
  fireEvent.keyDown(root, { key: 'ArrowDown' });
  const group = screen.getByRole('treeitem', { name: 'Group' });
  expect(document.activeElement).toBe(group);
  fireEvent.keyDown(group, { key: 'ArrowLeft' });
  expect(screen.queryByText('A')).toBeNull();
  fireEvent.keyDown(group, { key: 'ArrowLeft' });
  expect(document.activeElement).toBe(root);
});

it('allows bulk selection while submitting leaf IDs only', () => {
  const change = vi.fn();
  render(<Tree data={data} returnOnlyLeaves onValueChange={change} />);
  fireEvent.click(box('Root'));
  expect(change).toHaveBeenCalledWith([2, '2']);
});
