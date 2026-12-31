import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { OnChangeFn, RowSelectionState, Updater } from '@tanstack/react-table';
import type { GridDataLoader, GridProps, GridQuery } from '../../types';

function apply<T>(updater: Updater<T>, previous: T): T {
  return typeof updater === 'function' ? (updater as (value: T) => T)(previous) : updater;
}

export function useGridQuery({ query, onQueryChange, onPageFetch, pageSize }: Pick<GridProps,
  'query' | 'onQueryChange' | 'onPageFetch' | 'pageSize'>) {
  const [local, setLocal] = useState<GridQuery>(() => ({
    pagination: { pageIndex: 0, pageSize: pageSize ?? 10 },
    sorting: [], columnFilters: [], globalFilter: '',
  }));
  const current = query ?? local;
  const ref = useRef(current);
  ref.current = current;
  const update = (next: GridQuery, paginationChanged = false) => {
    const previousPageIndex = ref.current.pagination.pageIndex;
    if (!query) {
      ref.current = next;
      setLocal(next);
    }
    onQueryChange?.(next);
    if (paginationChanged || previousPageIndex !== next.pagination.pageIndex) onPageFetch?.(next.pagination);
  };
  const changeSorting: OnChangeFn<GridQuery['sorting']> = updater => {
    const prev = ref.current;
    update({ ...prev, sorting: apply(updater, prev.sorting), pagination: { ...prev.pagination, pageIndex: 0 } });
  };
  const changeFilters: OnChangeFn<GridQuery['columnFilters']> = updater => {
    const prev = ref.current;
    update({ ...prev, columnFilters: apply(updater, prev.columnFilters), pagination: { ...prev.pagination, pageIndex: 0 } });
  };
  const changeGlobal: OnChangeFn<string> = updater => {
    const prev = ref.current;
    update({ ...prev, globalFilter: apply(updater, prev.globalFilter), pagination: { ...prev.pagination, pageIndex: 0 } });
  };
  const changePagination: OnChangeFn<GridQuery['pagination']> = updater => {
    const prev = ref.current;
    const next = apply(updater, prev.pagination);
    update({ ...prev, pagination: next.pageSize !== prev.pagination.pageSize ? { ...next, pageIndex: 0 } : next }, true);
  };
  return { current, changeSorting, changeFilters, changeGlobal, changePagination };
}

const emptyRows: Record<string, any>[] = [];

export function useGridData(query: GridQuery, loadData: GridDataLoader | undefined,
  supplied: GridProps['data']) {
  const [result, setResult] = useState<{
    query: GridQuery; loader: GridDataLoader; data: Record<string, any>[]; totalCount: number;
  }>();
  const [error, setError] = useState<{ query: GridQuery; loader: GridDataLoader; message: string }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!loadData) return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) return loadData(query, { signal: controller.signal });
      return undefined;
    }).then(response => {
      if (controller.signal.aborted) return;
      if (!response || !Array.isArray(response.data) || !Number.isFinite(response.totalCount) || response.totalCount < 0) {
        throw new Error('Invalid grid response.');
      }
      setResult({ query, loader: loadData, ...response });
      setError(undefined);
    }).catch(reason => {
      if (!controller.signal.aborted) setError({ query, loader: loadData,
        message: reason instanceof Error ? reason.message : 'Unable to load records.' });
    });
    return () => controller.abort();
  }, [query, loadData, attempt]);
  const active = result?.query === query && result.loader === loadData ? result : undefined;
  const activeError = error?.query === query && error.loader === loadData ? error : undefined;
  const retry = () => { setError(undefined); setResult(undefined); setAttempt(n => n + 1); };
  return {
    data: loadData ? active?.data ?? emptyRows : supplied ?? emptyRows,
    totalCount: active?.totalCount,
    loading: !!loadData && !active && !activeError,
    error: activeError?.message,
    retry,
  };
}

/** Preserve selected records across server pages and reconcile refreshed records by ID. */
export function useGridSelection(data: Record<string, any>[], serverSide: boolean,
  getRowId: GridProps['getRowId'], onSelectionChange: GridProps['onSelectionChange']) {
  const { ids, unique } = useMemo(() => {
    const raw = data.map((row, index) => getRowId ? getRowId(row, index)
      : row.id !== undefined && row.id !== null ? String(row.id) : undefined);
    const counts = new Map<string, number>();
    for (const id of raw) if (id !== undefined) counts.set(id, (counts.get(id) ?? 0) + 1);
    const used = new Set(counts.keys());
    const unique = raw.map(id => id !== undefined && counts.get(id) === 1);
    const ids = raw.map((id, index) => {
      if (id !== undefined && unique[index]) return id;
      let fallback = 'index:' + index;
      while (used.has(fallback)) fallback += '_';
      used.add(fallback);
      return fallback;
    });
    return { ids, unique };
  }, [data, getRowId]);
  const byId = useMemo(() => new Map(data.map((row, index) => [ids[index], row])), [data, ids]);
  const [selected, setSelected] = useState<Map<string, Record<string, any>>>(() => new Map());
  const ref = useRef(selected);
  ref.current = selected;
  const selection = useMemo<RowSelectionState>(() => Object.fromEntries(
    [...selected.keys()].map(id => [id, true]),
  ), [selected]);
  const notifyRef = useRef(onSelectionChange);
  notifyRef.current = onSelectionChange;
  useEffect(() => {
    const previous = ref.current;
    const next = new Map(previous);
    let removed = false;
    let changed = false;
    for (const [id, row] of previous) {
      const refreshed = byId.get(id);
      if (refreshed && refreshed !== row) { next.set(id, refreshed); changed = true; }
      else if (!refreshed && !serverSide) { next.delete(id); removed = changed = true; }
    }
    if (changed) {
      ref.current = next;
      setSelected(next);
      if (removed) notifyRef.current?.([...next.values()]);
    }
  }, [byId, serverSide]);
  const changeSelection: OnChangeFn<RowSelectionState> = updater => {
    const previous = ref.current;
    const nextState = apply(updater, Object.fromEntries([...previous.keys()].map(id => [id, true])));
    const next = new Map<string, Record<string, any>>();
    for (const [id, checked] of Object.entries(nextState)) {
      const row = byId.get(id) ?? previous.get(id);
      if (checked && row) next.set(id, row);
    }
    ref.current = next;
    setSelected(next);
    notifyRef.current?.([...next.values()]);
  };
  return { selection, changeSelection, selectedRows: [...selected.values()],
    rowId: (row: Record<string, any>, index: number) => ids[index] ?? String(row.id ?? 'index:' + index),
    canSelect: (index: number) => unique[index] || (!serverSide && data[index]?.id == null && !getRowId) };
}
