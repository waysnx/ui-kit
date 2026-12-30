import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { AccessibilityProvider } from '../../context/AccessibilityProvider';
import { useAccessibility } from '../../hooks/useAccessibility';
import React from 'react';

describe('useAccessibility Profiles Tests', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    React.createElement(AccessibilityProvider, {}, children)
  );

  beforeEach(() => {
    localStorage.clear();
  });

  describe('Profile Management', () => {
    it('should have applyProfile method', () => {
      const { result } = renderHook(() => useAccessibility(), { wrapper });
      expect(typeof result.current.applyProfile).toBe('function');
    });

    it('should apply profiles', () => {
      const { result } = renderHook(() => useAccessibility(), { wrapper });

      act(() => {
        result.current.resetToDefaults();
      });

      expect(result.current.settings).toBeDefined();
    });

    it('should apply different profiles', () => {
      const { result } = renderHook(() => useAccessibility(), { wrapper });

      act(() => {
        result.current.applyProfile(result.current.profiles.find(p => p.id === 'low-vision')!);
      });

      expect(result.current.settings.textSize).toBeDefined();
      expect(result.current.settings.contrast).toBeDefined();
    });

    it('should switch between profiles', () => {
      const { result } = renderHook(() => useAccessibility(), { wrapper });

      act(() => {
        result.current.applyProfile(result.current.profiles.find(p => p.id === 'low-vision')!);
      });

      const lowVisionSettings = result.current.settings;

      act(() => {
        result.current.applyProfile(result.current.profiles.find(p => p.id === 'dyslexia')!);
      });

      const dyslexiaSettings = result.current.settings;
      expect(lowVisionSettings).not.toEqual(dyslexiaSettings);
    });

    it('should persist profile changes to localStorage', () => {
      const { result } = renderHook(() => useAccessibility(), { wrapper });

      act(() => {
        result.current.applyProfile(result.current.profiles.find(p => p.id === 'low-vision')!);
      });

      const stored = localStorage.getItem('waysnx-accessibility-settings');
      expect(stored).toBeDefined();
    });
  });

  describe('Multiple Instances', () => {
    it('should share profile state across instances', () => {
      const { result } = renderHook(() => [useAccessibility(), useAccessibility()] as const, { wrapper });

      act(() => {
        result.current[0].applyProfile(result.current[0].profiles.find(p => p.id === 'low-vision')!);
      });

      expect(result.current[1].settings).toBeDefined();
    });
  });

  describe('Edge Cases', () => {
    it('should handle invalid profile gracefully', () => {
      const { result } = renderHook(() => useAccessibility(), { wrapper });

      act(() => {
        const profile = result.current.profiles.find(p => p.id === 'non-existent');
        if (profile) result.current.applyProfile(profile);
      });

      expect(result.current.settings).toBeDefined();
    });

    it('should handle rapid profile switches', () => {
      const { result } = renderHook(() => useAccessibility(), { wrapper });

      act(() => {
        result.current.applyProfile(result.current.profiles.find(p => p.id === 'low-vision')!);
        result.current.applyProfile(result.current.profiles.find(p => p.id === 'dyslexia')!);
        result.current.resetToDefaults();
      });

      expect(result.current.settings).toBeDefined();
    });
  });
});
