import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Tree, type TreeNode } from '../src/components/Tree';
import { resolveField } from '../../ui-form-builder/src/DynamicField';
import { DynamicForm } from '../../ui-form-builder/src/DynamicForm';
import { DEFAULT_LAYOUT_SETTINGS } from '../../ui-form-builder/src/types';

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

const departments: TreeNode[] = [{ name: 'Departments', value: 10, hasChildren: true, options: [] }];
const expandBranch = (name: string) => fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }));

function LazySelection({ controlled, load, change, source = departments, cascade = true }: {
  controlled: boolean;
  load: (node: TreeNode) => Promise<TreeNode[]>;
  change: (ids: (string | number)[]) => void;
  source?: TreeNode[];
  cascade?: boolean;
}) {
  const [value, setValue] = React.useState<(string | number)[]>([]);
  return <Tree data={source} loadChildren={load} returnOnlyLeaves cascadeSelection={cascade}
    value={controlled ? value : undefined} onValueChange={ids => {
      if (!Array.isArray(ids)) throw new Error('Expected leaf IDs');
      change(ids);
      if (controlled) setValue(ids);
    }} />;
}

it.each([true, false])('synchronizes lazy leaf checks and clears them (controlled=%s)', async controlled => {
  const change = vi.fn();
  const load = async () => [
    { name: 'Sales', value: 1 }, { name: 'Support', value: '1' },
    { name: 'Locked', value: 2, disabled: true }, { name: 'Heading', value: 3, selectable: false },
  ];
  const view = <LazySelection controlled={controlled} load={load} change={change} />;
  const { rerender } = render(view);
  fireEvent.click(box('Departments'));
  expect(box('Departments').checked).toBe(true);
  expect(change.mock.calls).toEqual([[[]]]);
  expandBranch('Departments');
  await screen.findByText('Sales');
  expect(box('Sales').checked).toBe(true);
  expect(box('Support').checked).toBe(true);
  expect(box('Locked').checked).toBe(false);
  expect(box('Heading').checked).toBe(false);
  rerender(<LazySelection controlled={controlled} load={load} change={change} />);
  expandBranch('Departments');
  expandBranch('Departments');
  expect(box('Departments').checked).toBe(true);
  expect(change.mock.calls).toEqual([[[]], [[1, '1']]]);
  fireEvent.click(box('Departments'));
  expect(box('Sales').checked).toBe(false);
  expect(box('Support').checked).toBe(false);
  expect(change.mock.calls).toEqual([[[]], [[1, '1']], [[]]]);
});

it.each([true, false])('carries pending selection into nested branches through retry (controlled=%s)', async controlled => {
  const change = vi.fn();
  const load = vi.fn().mockResolvedValueOnce([
    { name: 'Sales', value: 1 }, { name: 'Teams', value: 2, hasChildren: true, options: [] },
  ]).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([{ name: 'East', value: 3 }]);
  render(<LazySelection controlled={controlled} load={load} change={change} />);
  fireEvent.click(box('Departments'));
  expandBranch('Departments');
  await screen.findByText('Teams');
  expect(box('Teams').checked).toBe(true);
  expandBranch('Teams');
  const retry = await screen.findByRole('button', { name: /retry/i });
  expect(change.mock.calls).toEqual([[[]], [[1]]]);
  fireEvent.click(retry);
  await screen.findByText('East');
  expect(box('Sales').checked).toBe(true);
  expect(box('East').checked).toBe(true);
  expect(change.mock.calls).toEqual([[[]], [[1]], [[1, 3]]]);
  fireEvent.click(box('Departments'));
  expect(box('East').checked).toBe(false);
  expect(change).toHaveBeenLastCalledWith([]);
});

it.each(['uncheck', 'replace', 'independent'])('does not cascade after %s', async action => {
  const change = vi.fn();
  const load = async () => [{ name: 'Sales', value: 1 }];
  const { rerender } = render(<LazySelection controlled load={load} change={change} cascade={action !== 'independent'} />);
  fireEvent.click(box('Departments'));
  if (action === 'uncheck') fireEvent.click(box('Departments'));
  if (action === 'replace') rerender(<LazySelection controlled load={load} change={change} source={[...departments]} />);
  expandBranch('Departments');
  await screen.findByText('Sales');
  expect(box('Sales').checked).toBe(false);
  expect(change.mock.calls).toEqual(action === 'uncheck' ? [[[]], [[]]] : [[[]]]);
});

it.each([true, false])('reports the selected node once when loading returns no children (controlled=%s)', async controlled => {
  const change = vi.fn();
  render(<LazySelection controlled={controlled} load={async () => []} change={change} />);
  fireEvent.click(box('Departments'));
  expandBranch('Departments');
  await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
  expect(box('Departments').checked).toBe(true);
  expect(change.mock.calls).toEqual([[[]], [[10]]]);
});

function deferredChildren() {
  let resolve!: (children: TreeNode[]) => void;
  const promise = new Promise<TreeNode[]>(done => { resolve = done; });
  return { load: () => promise, resolve };
}

const teams = [{ name: 'East', value: 1 }, { name: 'West', value: '1' }];

it('clears pending lazy checks on every DynamicForm reset but keeps them during ordinary edits', async () => {
  const request = deferredChildren();
  const loadChildren = vi.fn(request.load);
  const change = vi.fn(), submit = vi.fn();
  let form!: { reset: () => void };
  const schema = {
    type: 'object' as const,
    properties: {
      items: {
        type: 'array', 'x-component': 'tree', 'x-data': departments, default: [],
        'x-tree-config': { valueMode: 'leaves' as const, selectionResetKey: 'external', loadChildren },
      },
      note: { type: 'string', title: 'Note' },
    },
  };
  const formLayout = {
    rows: ['items', 'note'].map(fieldName => ({ cells: [{ settings: { fieldName } }] })),
    settings: {
      ...DEFAULT_LAYOUT_SETTINGS,
      buttons: [{ label: 'Submit', name: 'submit', type: 'submit' as const, appearance: 'primary' }],
    },
  };
  render(<DynamicForm schema={schema} formLayout={formLayout} onFormReady={api => { form = api; }}
    onFieldChange={change} onSubmit={submit} />);
  fireEvent.click(box('Departments'));
  expandBranch('Departments');
  expect(loadChildren).toHaveBeenCalledTimes(1);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'edited' } });
  expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('edited');
  expect(box('Departments').checked).toBe(true);
  act(() => form.reset());
  expect(box('Departments').checked).toBe(false);
  fireEvent.click(box('Departments'));
  expect(box('Departments').checked).toBe(true);
  act(() => form.reset());
  await act(async () => request.resolve(teams));
  for (const name of ['Departments', 'East', 'West']) expect(box(name).checked).toBe(false);
  expect(loadChildren).toHaveBeenCalledTimes(1);
  expect(change.mock.calls.filter(([name]) => name === 'items').map(([, ids]) => ids)).toEqual([[], []]);
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  expect(submit.mock.calls[0][0].items).toEqual([]);
});

it('distinguishes empty controlled feedback from a reset during a request', async () => {
  const request = deferredChildren();
  const change = vi.fn();
  const field = (key: number) => <Tree data={departments} value={[]} selectionResetKey={key}
    loadChildren={request.load} returnOnlyLeaves onValueChange={change} />;
  const { rerender } = render(field(0));
  fireEvent.click(box('Departments'));
  expandBranch('Departments');
  rerender(field(0));
  expect(box('Departments').checked).toBe(true);
  rerender(field(1));
  expect(box('Departments').checked).toBe(false);
  await act(async () => request.resolve(teams));
  for (const name of ['Departments', 'East', 'West']) expect(box(name).checked).toBe(false);
  expect(change.mock.calls).toEqual([[[]]]);
});

it('resets loaded controlled leaves without losing the child cache', async () => {
  const request = deferredChildren();
  const change = vi.fn();
  const field = (key: number, value: (number | string)[]) => <Tree data={departments}
    value={value} selectionResetKey={key} loadChildren={request.load} returnOnlyLeaves onValueChange={change} />;
  const { rerender } = render(field(0, []));
  fireEvent.click(box('Departments'));
  expandBranch('Departments');
  await act(async () => request.resolve(teams));
  expect(change.mock.calls).toEqual([[[]], [[1, '1']]]);
  rerender(field(0, change.mock.calls[1][0]));
  for (const name of ['Departments', 'East', 'West']) expect(box(name).checked).toBe(true);
  rerender(field(1, []));
  for (const name of ['Departments', 'East', 'West']) expect(box(name).checked).toBe(false);
  expect(change.mock.calls).toEqual([[[]], [[1, '1']]]);
});

it('discards a pending selection and late children when a source reuses the same ID', async () => {
  const old = deferredChildren(), current = deferredChildren();
  const change = vi.fn();
  const { rerender } = render(<LazySelection controlled load={old.load} change={change} />);
  fireEvent.click(box('Departments'));
  expandBranch('Departments');
  rerender(<LazySelection controlled source={[{ ...departments[0], name: 'Replacement' }]}
    load={current.load} change={change} />);
  await act(async () => current.resolve(teams));
  await act(async () => old.resolve([{ name: 'Stale', value: 99 }]));
  expect(screen.queryByText('Stale')).toBeNull();
  for (const name of ['Replacement', 'East', 'West']) expect(box(name).checked).toBe(false);
  expect(change.mock.calls).toEqual([[[]]]);
});

it('preserves a new controlled form selection when an earlier request completes after reset', async () => {
  const request = deferredChildren();
  const change = vi.fn();
  const field = (selectionResetKey: string, value: string[]) => resolveField('items', {
    type: 'array', 'x-component': 'tree', 'x-data': departments,
    'x-tree-config': { valueMode: 'leaves', loadChildren: request.load, selectionResetKey },
  }, value, change, true).component;
  const { rerender } = render(<>{field('before', [])}</>);
  fireEvent.click(box('Departments'));
  expandBranch('Departments');
  rerender(<>{field('after', ['1'])}</>);
  await act(async () => request.resolve(teams));
  expect(box('East').checked).toBe(false);
  expect(box('West').checked).toBe(true);
  expect(box('Departments').indeterminate).toBe(true);
  expect(change.mock.calls).toEqual([[[]]]);
});
