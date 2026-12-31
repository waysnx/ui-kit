import React from 'react';
import { act, cleanup, render, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useDebounce } from '../src/hooks/useDebounce';
import { LiveComponentRenderer } from '../../ui-docs/src/components/LiveComponentRenderer';
import { ComponentRegistry } from '../../ui-docs/src/registry/ComponentRegistry';
import { RegistryProvider } from '../../ui-docs/src/registry/RegistryProvider';
import { DocumentationContext } from '../../ui-docs/src/context/DocumentationContext';
import type { DocumentationContextValue } from '../../ui-docs/src/context/DocumentationContext';
import { useDocumentationSearch } from '../../ui-docs/src/hooks/useDocumentationSearch';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

it('debounces the latest value and cancels pending updates on unmount', () => {
  vi.useFakeTimers();
  const { result, rerender, unmount } = renderHook(({ value, delay }) => useDebounce(value, delay), {
    initialProps: { value: 'a', delay: 300 },
  });
  expect(result.current).toBe('a');
  rerender({ value: 'b', delay: 300 });
  act(() => { vi.advanceTimersByTime(200); });
  rerender({ value: 'c', delay: 100 });
  act(() => { vi.advanceTimersByTime(99); });
  expect(result.current).toBe('a');
  act(() => { vi.advanceTimersByTime(1); });
  expect(result.current).toBe('c');
  rerender({ value: 'd', delay: 100 });
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it('preserves live component state across prop updates and shows missing fallbacks', () => {
  const registry = new ComponentRegistry();
  registry.register('pkg', 'Counter', function Counter({ label }: { label: string }) {
    const [count, setCount] = React.useState(0);
    return <button onClick={() => setCount(count + 1)}>{label}: {count}</button>;
  });
  const tree = (label: string, name = 'Counter') => <RegistryProvider registry={registry}>
    <LiveComponentRenderer packageName="pkg" exportName={name} props={{ label }} fallback={<span>Unavailable</span>} />
  </RegistryProvider>;
  const view = render(tree('One'));
  act(() => { view.getByRole('button').click(); });
  view.rerender(tree('Two'));
  expect(view.getByRole('button').textContent).toBe('Two: 1');
  view.rerender(tree('Two', 'Missing'));
  expect(view.getByText('Unavailable')).toBeTruthy();
});

it('ignores stale documentation search responses after clearing', async () => {
  vi.useFakeTimers();
  let resolve!: (value: never[]) => void;
  const search = vi.fn(() => new Promise<never[]>(r => { resolve = r; }));
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    <DocumentationContext.Provider value={{ search } as unknown as DocumentationContextValue}>{children}</DocumentationContext.Provider>;
  const { result } = renderHook(() => useDocumentationSearch({ debounceMs: 10 }), { wrapper });
  act(() => { result.current.setQuery('button'); });
  act(() => { vi.advanceTimersByTime(10); });
  expect(result.current.isSearching).toBe(true);
  act(() => { result.current.clearSearch(); });
  await act(async () => { resolve([]); });
  expect(result.current.isSearching).toBe(false);
  expect(result.current.results).toEqual([]);
});
