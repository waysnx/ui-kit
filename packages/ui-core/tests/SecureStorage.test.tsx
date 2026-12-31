import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { useSecureStorage } from '../../ui-security/src/hooks/useSecureStorage';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

it.each(['local', 'session'] as const)('clears only the selected %s storage key', type => {
  const storage = type === 'local' ? window.localStorage : window.sessionStorage;
  storage.setItem('other-app', 'keep');
  const { result } = renderHook(() => useSecureStorage<string>('mine', { storageType: type, defaultValue: 'empty' }));
  act(() => result.current.setValue('saved'));
  expect(storage.getItem('mine')).toBe('ENC:' + btoa('"saved"'));
  act(() => result.current.clear());
  expect(storage.getItem('mine')).toBeNull();
  expect(storage.getItem('other-app')).toBe('keep');
  expect(result.current.value).toBe('empty');
});

it('reads existing values and round-trips Unicode and functional updates', () => {
  localStorage.setItem('mine', 'ENC:' + btoa('"old"'));
  const { result, rerender } = renderHook(({ name }) => useSecureStorage<string>(name, { defaultValue: '' }), {
    initialProps: { name: 'mine' },
  });
  expect(result.current.value).toBe('old');
  act(() => {
    result.current.setValue('東京');
    result.current.setValue(previous => previous + '!');
  });
  expect(result.current.value).toBe('東京!');
  rerender({ name: 'other' });
  expect(result.current.value).toBe('');
  rerender({ name: 'mine' });
  expect(result.current.value).toBe('東京!');
});

it('renders on the server without browser storage', () => {
  vi.stubGlobal('window', undefined);
  function Example() { return <span>{useSecureStorage('key', { defaultValue: 'initial' }).value}</span>; }
  expect(renderToString(<Example />)).toContain('initial');
  vi.unstubAllGlobals();
});

it('handles storage access blocked by the browser', () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new DOMException('Blocked', 'SecurityError'); });
  const { result } = renderHook(() => useSecureStorage('key', { defaultValue: 'initial' }));
  expect(result.current.value).toBe('initial');
  expect(() => act(() => result.current.clear())).not.toThrow();
});
