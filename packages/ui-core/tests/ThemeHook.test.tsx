import React from 'react';
import { renderHook, cleanup, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { useTheme } from '../../ui-visualization/src/hooks/useTheme';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('renders the automatic theme on the server without browser globals', () => {
  vi.stubGlobal('window', undefined);
  function Example() { return <span>{useTheme().theme}</span>; }
  expect(renderToString(<Example />)).toContain('light');
});

it('only follows system changes while auto mode is selected', () => {
  let listener: ((event: MediaQueryListEvent) => void) | undefined;
  const media = {
    matches: true,
    addEventListener: (_: string, fn: typeof listener) => { listener = fn; },
    removeEventListener: () => { listener = undefined; },
  };
  vi.stubGlobal('matchMedia', () => media);
  const { result } = renderHook(() => useTheme());
  expect(result.current.theme).toBe('dark');
  act(() => result.current.setTheme('light'));
  expect(listener).toBeUndefined();
  expect(result.current.theme).toBe('light');
  act(() => result.current.setTheme('auto'));
  act(() => listener?.({ matches: false } as MediaQueryListEvent));
  expect(result.current.theme).toBe('light');
});
