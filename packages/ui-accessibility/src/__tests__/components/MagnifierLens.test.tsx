import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { AccessibilityProvider } from '../../context/AccessibilityProvider';
import { Magnifier } from '../../components/Magnifier/Magnifier';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Magnifier lens', () => {
  it('renders hovered text in a decorative lens and removes it on leave', () => {
    let frame: FrameRequestCallback | undefined;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => { frame = callback; return 1; });
    const { container, getByText } = render(
      <AccessibilityProvider persistSettings={false} defaultSettings={{ magnifier: true }}>
        <p>Readable text</p><Magnifier />
      </AccessibilityProvider>
    );
    const range = document.createRange();
    range.setStart(getByText('Readable text').firstChild!, 1);
    range.collapse(true);
    range.getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 20, width: 100, height: 20 } as DOMRect);
    const original = Object.getOwnPropertyDescriptor(document, 'caretRangeFromPoint');
    Object.defineProperty(document, 'caretRangeFromPoint', { configurable: true, value: () => range });
    const originalPosition = Object.getOwnPropertyDescriptor(document, 'caretPositionFromPoint');
    Object.defineProperty(document, 'caretPositionFromPoint', { configurable: true, value: undefined });
    try {
      fireEvent.mouseMove(window, { clientX: 10, clientY: 10 });
      act(() => frame?.(0));
      const lens = container.querySelector('.wx-magnifier');
      expect(lens?.getAttribute('aria-hidden')).toBe('true');
      expect(lens?.textContent).toBe('Readable text');
      fireEvent.mouseLeave(window);
      expect(container.querySelector('.wx-magnifier')).toBeNull();
    } finally {
      if (original) Object.defineProperty(document, 'caretRangeFromPoint', original);
      else Reflect.deleteProperty(document, 'caretRangeFromPoint');
      if (originalPosition) Object.defineProperty(document, 'caretPositionFromPoint', originalPosition);
      else Reflect.deleteProperty(document, 'caretPositionFromPoint');
    }
  });
});
