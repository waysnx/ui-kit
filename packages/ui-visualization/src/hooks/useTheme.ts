/**
 * @file hooks/useTheme.ts
 * Theme integration for visualization components.
 */

import { useState, useEffect, useCallback } from 'react';
import type { VisTheme } from '../types';

export interface UseThemeReturn {
  theme: 'light' | 'dark';
  setTheme: (theme: VisTheme) => void;
  isDark: boolean;
}

export function useTheme(initial: VisTheme = 'auto'): UseThemeReturn {
  const [mode, setMode] = useState<VisTheme>(initial);
  // Start with the same value on the server and during hydration.
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    if (mode !== 'auto' || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };
    setSystemTheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [mode]);

  const setTheme = useCallback((t: VisTheme) => {
    setMode(t);
  }, []);

  const theme = mode === 'auto' ? systemTheme : mode;
  return {
    theme,
    setTheme,
    isDark: theme === 'dark',
  };
}
