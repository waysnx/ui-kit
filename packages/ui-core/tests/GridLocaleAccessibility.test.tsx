import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Grid } from '../../ui-grid-builder/src/components/Grid/Grid';
import { formatGridDate } from '../../ui-grid-builder/src/components/Grid/formatGridDate';
import type { GridQuery } from '../../ui-grid-builder/src/types';

afterEach(cleanup);

it('formats calendar dates and month names in the selected locale', () => {
  const date = new Date('2026-03-15T12:00:00Z');
  expect(formatGridDate('2026-03-15', 'fr-FR', 'dd MMMM yyyy'))
    .toBe('15 ' + new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' }).format(date) + ' 2026');
  expect(formatGridDate('2026-02-30', 'en')).toBe('2026-02-30');
  expect(formatGridDate('2026-03-15', 'de-DE')).toBe(
    new Intl.DateTimeFormat('de-DE', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' }).format(date),
  );
  expect(formatGridDate('2026-03-15', 'en', "yyyy-MM-dd 'at' HH:mm")).toBe('2026-03-15 at 00:00');
});

it('uses accessible sort buttons and honors controlled query state', () => {
  const query: GridQuery = {
    pagination: { pageIndex: 1, pageSize: 10 }, sorting: [], columnFilters: [], globalFilter: '',
  };
  const change = vi.fn(), page = vi.fn();
  const view = render(<Grid columns={[{ key: 'date', title: 'Date', type: 'date' }]}
    data={[{ id: '1', date: '2026-03-15' }]} locale="de-DE" serverSide totalCount={20}
    query={query} onQueryChange={change} onPageFetch={page} />);
  const button = view.getByRole('button', { name: 'Date' });
  const header = view.getByRole('columnheader', { name: /Date/ });
  expect(header.getAttribute('aria-sort')).toBe('none');
  fireEvent.click(button);
  fireEvent.click(button);
  expect(change).toHaveBeenCalledTimes(2);
  expect(change.mock.calls[0][0]).toEqual(change.mock.calls[1][0]);
  expect(page).toHaveBeenCalledWith({ pageIndex: 0, pageSize: 10 });
  expect(header.getAttribute('aria-sort')).toBe('none');
  view.rerender(<Grid columns={[{ key: 'date', title: 'Date', type: 'date' }]}
    data={[{ id: '1', date: '2026-03-15' }]} locale="de-DE" serverSide totalCount={20}
    query={change.mock.calls[0][0]} onQueryChange={change} onPageFetch={page} />);
  expect(header.getAttribute('aria-sort')).toBe('ascending');
});
