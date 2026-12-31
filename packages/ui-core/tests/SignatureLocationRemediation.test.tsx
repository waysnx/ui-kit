import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SignaturePad } from '../../ui-media/src/components/SignaturePad/SignaturePad';
import { CurrentLocationButton } from '../../ui-maps/src/components/CurrentLocationButton/CurrentLocationButton';

const originalGeo = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
function setGeo(value: unknown) { Object.defineProperty(navigator, 'geolocation', { configurable: true, value }); }
afterEach(() => {
  cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  if (originalGeo) Object.defineProperty(navigator, 'geolocation', originalGeo);
  else Reflect.deleteProperty(navigator, 'geolocation');
});

describe('signature and location lifecycle', () => {
  it('saves and clears a pointer signature', () => {
    class Pointer extends MouseEvent {
      pointerId: number;
      constructor(type: string, init: MouseEventInit & { pointerId?: number } = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 1;
      }
    }
    vi.stubGlobal('PointerEvent', Pointer);
    const ctx = { beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
      clearRect: vi.fn(), fillRect: vi.fn(), drawImage: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as any);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,test');
    const save = vi.fn();
    render(<SignaturePad onSave={save} />);
    const canvas = screen.getByRole('img', { name: 'Signature pad' });
    fireEvent.pointerDown(canvas, { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.pointerUp(canvas, { pointerId: 1 });
    fireEvent.click(screen.getByText('Save Signature'));
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ isEmpty: false }));
    fireEvent.click(screen.getByText('Clear'));
    fireEvent.click(screen.getByText('Save Signature'));
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ isEmpty: true }));
  });

  it('reports unsupported geolocation and respects external loading', () => {
    setGeo(undefined);
    const error = vi.fn();
    const { rerender } = render(<CurrentLocationButton loading onError={error} />);
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true);
    rerender(<CurrentLocationButton onError={error} />);
    fireEvent.click(screen.getByRole('button'));
    expect(error).toHaveBeenCalledWith(expect.objectContaining({ code: 2 }));
  });

  it('reports permission errors and restores the button', () => {
    const denied = { code: 1, message: 'Permission denied' };
    const getCurrentPosition = vi.fn((_success, failure) => failure(denied));
    setGeo({ getCurrentPosition });
    const error = vi.fn();
    render(<CurrentLocationButton onError={error} />);
    fireEvent.click(screen.getByRole('button'));
    expect(error).toHaveBeenCalledWith(denied);
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(false);
  });
});
