import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Grid } from '../../ui-grid-builder/src/components/Grid/Grid';
import type { GridQuery } from '../../ui-grid-builder/src/types';

afterEach(cleanup);
const columns = [{ key: 'name', title: 'Name' }, { key: 'score', title: 'Score' }];
const rows = [{ id: 'a', name: 'Alice', score: 20 }, { id: 'b', name: 'Bob', score: 1 }];
const initial: GridQuery = {
  pagination: { pageIndex: 1, pageSize: 1 }, sorting: [], columnFilters: [], globalFilter: '',
};

it('emits a complete server query and resets pagination on sort and filter', () => {
  const change = vi.fn();
  render(<Grid columns={columns} data={[rows[0]]} serverSide totalCount={2}
    query={initial} onQueryChange={change} showGlobalFilter />);
  fireEvent.click(screen.getByRole('columnheader', { name: /Score/ }));
  expect(change.mock.calls[0][0]).toMatchObject({
    pagination: { pageIndex: 0, pageSize: 1 }, sorting: [{ id: 'score' }],
  });
  fireEvent.click(screen.getByRole('button', { name: 'Filter name' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Filter name' }), { target: { value: 'Ali' } });
  expect(change.mock.calls[1][0]).toMatchObject({
    pagination: { pageIndex: 0, pageSize: 1 },
    columnFilters: [{ id: 'name', value: { operator: 'contains', value: 'Ali' } }],
  });
});

it('ignores late server results and uses the latest filtered total', async () => {
  const pending: Array<{ query: GridQuery; signal: AbortSignal; resolve: (value: any) => void }> = [];
  const load = vi.fn((query: GridQuery, { signal }: { signal: AbortSignal }) =>
    new Promise<{ data: typeof rows; totalCount: number }>(resolve => pending.push({ query, signal, resolve })));
  function Example() {
    const [query, setQuery] = useState<GridQuery>({ ...initial, pagination: { pageIndex: 0, pageSize: 1 } });
    return <Grid title="People" columns={columns} serverSide query={query} onQueryChange={setQuery}
      loadData={load} showGlobalFilter />;
  }
  render(<Example />);
  await waitFor(() => expect(pending).toHaveLength(1));
  fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: 'Bob' } });
  await waitFor(() => expect(pending).toHaveLength(2));
  expect(pending[0].signal.aborted).toBe(true);
  await act(async () => pending[1].resolve({ data: [rows[1]], totalCount: 1 }));
  expect(screen.getByText('Bob')).toBeTruthy();
  await act(async () => pending[0].resolve({ data: [rows[0]], totalCount: 100 }));
  expect(screen.queryByText('Alice')).toBeNull();
  expect(screen.getByText(/1[–-]1/).textContent).toContain('of 1');
});

it('keeps selected records by ID across pages, refreshes and clears them together', () => {
  const change = vi.fn();
  const action = vi.fn();
  const view = (data: typeof rows) => <Grid columns={columns} data={data} serverSide totalCount={2}
    showRowSelection onSelectionChange={change} selectionActions={[{ label: 'Bulk', onClick: action }]} />;
  const { rerender } = render(view([rows[0]]));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select row a' }));
  rerender(view([rows[1]]));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select row b' }));
  expect(change).toHaveBeenLastCalledWith([rows[0], rows[1]]);
  const refreshed = { ...rows[1], score: 99 };
  rerender(view([refreshed]));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select row b' }));
  expect(change).toHaveBeenLastCalledWith([rows[0]]);
  fireEvent.click(screen.getByRole('button', { name: 'Bulk' }));
  expect(action).toHaveBeenLastCalledWith([rows[0]]);
  fireEvent.click(screen.getByText('Clear'));
  expect(change).toHaveBeenLastCalledWith([]);
});

it('sorts and filters all local rows before pagination', () => {
  render(<Grid columns={columns} data={rows} pageSize={1} showGlobalFilter />);
  fireEvent.click(screen.getByRole('columnheader', { name: /Score/ }));
  fireEvent.click(screen.getByRole('columnheader', { name: /Score/ }));
  expect(screen.getByText('Bob')).toBeTruthy();
  fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: 'Alice' } });
  expect(screen.getByText('Alice')).toBeTruthy();
  expect(screen.queryByText('Bob')).toBeNull();
});

it('does not allow server selection without a stable record ID', () => {
  render(<Grid columns={columns} data={[{ name: 'Unknown' }]} serverSide totalCount={1} showRowSelection />);
  expect((screen.getByRole('checkbox', { name: /Select row/ }) as HTMLInputElement).disabled).toBe(true);
});

it('leaves server rows in the supplied order and does not filter the current page locally', () => {
  const query: GridQuery = {
    ...initial, pagination: { pageIndex: 0, pageSize: 2 },
    sorting: [{ id: 'score', desc: false }],
    columnFilters: [{ id: 'name', value: { operator: 'contains', value: 'Bob' } }],
  };
  render(<Grid columns={columns} data={rows} serverSide totalCount={2} query={query} />);
  const cells = screen.getAllByRole('cell').map(cell => cell.textContent);
  expect(cells).toEqual(['Alice', '20', 'Bob', '1']);
});

it('preserves the selected record when local rows are sorted', () => {
  const change = vi.fn();
  render(<Grid columns={columns} data={rows} showRowSelection onSelectionChange={change} />);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select row a' }));
  fireEvent.click(screen.getByRole('columnheader', { name: /Score/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select row b' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select row a' }));
  expect(change).toHaveBeenLastCalledWith([rows[1]]);
});

it('keeps the legacy page callback and resets the page on page-size changes', () => {
  const fetch = vi.fn();
  const change = vi.fn();
  render(<Grid columns={columns} data={rows} serverSide totalCount={20}
    pageSize={5} onPageFetch={fetch} onQueryChange={change} />);
  fireEvent.click(screen.getByRole('button', { name: '2' }));
  expect(fetch).toHaveBeenLastCalledWith({ pageIndex: 1, pageSize: 5 });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '10' } });
  expect(fetch).toHaveBeenLastCalledWith({ pageIndex: 0, pageSize: 10 });
  expect(change.mock.calls.at(-1)?.[0].pagination).toEqual({ pageIndex: 0, pageSize: 10 });
});

it('prevents selection when record IDs are duplicated', () => {
  render(<Grid columns={columns} data={[rows[0], { ...rows[1], id: 'a' }]}
    serverSide totalCount={2} showRowSelection />);
  expect(screen.getAllByRole('checkbox', { name: /Select row/ })
    .every(element => (element as HTMLInputElement).disabled)).toBe(true);
});

it('retries a failed server request', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce({ data: [rows[0]], totalCount: 1 });
  render(<Grid columns={columns} serverSide loadData={load} />);
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Offline Retry');
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('Alice')).toBeTruthy();
  expect(load).toHaveBeenCalledTimes(2);
});
