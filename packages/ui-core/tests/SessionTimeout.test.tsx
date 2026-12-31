import React, { StrictMode } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SessionProvider, useSession } from '../../ui-security/src/providers/SessionProvider';
import type { SessionService } from '../../ui-security/src/services/SessionService';

const service = {} as SessionService;

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-01-01T00:00:00Z')); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

it('warns and expires once per idle cycle, then rearms after activity', () => {
  const warning = vi.fn();
  const expire = vi.fn();
  const { result, unmount } = renderHook(() => useSession(), {
    wrapper: ({ children }) => <StrictMode><SessionProvider sessionService={service}
      idleTimeoutMs={5000} warningTimeoutMs={2000} onIdleWarning={warning} onSessionExpire={expire}>
      {children}
    </SessionProvider></StrictMode>,
  });
  act(() => vi.advanceTimersByTime(4000));
  expect(warning).toHaveBeenCalledTimes(1);
  expect(result.current.idleTimeRemaining).toBe(1000);
  act(() => vi.advanceTimersByTime(3000));
  expect(expire).toHaveBeenCalledTimes(1);
  expect(result.current.isIdle).toBe(true);
  act(() => result.current.markActivity());
  expect(result.current.isIdle).toBe(false);
  act(() => vi.advanceTimersByTime(5000));
  expect(warning).toHaveBeenCalledTimes(2);
  expect(expire).toHaveBeenCalledTimes(2);
  unmount();
  act(() => vi.advanceTimersByTime(10000));
  expect(expire).toHaveBeenCalledTimes(2);
});

it('uses the latest callbacks without rearming a warning on rerender', () => {
  const first = vi.fn();
  const next = vi.fn();
  let current = first;
  const { result, rerender } = renderHook(() => useSession(), {
    wrapper: ({ children }) => <SessionProvider sessionService={service} idleTimeoutMs={6000}
      warningTimeoutMs={2000} onIdleWarning={current}>{children}</SessionProvider>,
  });
  act(() => vi.advanceTimersByTime(2000));
  current = next;
  rerender();
  act(() => vi.advanceTimersByTime(2000));
  expect(first).toHaveBeenCalledTimes(1);
  expect(next).not.toHaveBeenCalled();
  act(() => result.current.markActivity());
  act(() => vi.advanceTimersByTime(2000));
  expect(next).toHaveBeenCalledTimes(1);
});

it('does not warn after a delayed timer has already reached expiration', () => {
  const warning = vi.fn();
  const expire = vi.fn();
  renderHook(() => useSession(), {
    wrapper: ({ children }) => <SessionProvider sessionService={service} idleTimeoutMs={5000}
      warningTimeoutMs={2000} onIdleWarning={warning} onSessionExpire={expire}>{children}</SessionProvider>,
  });
  vi.setSystemTime(new Date('2026-01-01T00:00:10Z'));
  act(() => vi.advanceTimersByTime(1000));
  expect(warning).not.toHaveBeenCalled();
  expect(expire).toHaveBeenCalledTimes(1);
});
