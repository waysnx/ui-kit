import React from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { QRScanner } from '../../ui-media/src/components/QRScanner/QRScanner';
import { BarcodeScanner } from '../../ui-media/src/components/BarcodeScanner/BarcodeScanner';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function camera() {
  const stop = vi.fn();
  const stream = { getTracks: () => [{ stop }] };
  const getUserMedia = vi.fn().mockResolvedValue(stream);
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { mediaDevices: { getUserMedia } }));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(2);
  return { stop, stream, getUserMedia };
}

for (const Component of [QRScanner, BarcodeScanner]) {
  it(`${Component.name} delivers real decoder results and releases the camera`, async () => {
    const { stop, getUserMedia } = camera();
    const onScan = vi.fn();
    const decoder = { detect: vi.fn().mockResolvedValue([{ value: '123', format: 'CODE128' }]) };
    const view = render(<Component decoder={decoder} onScan={onScan} />);
    await waitFor(() => expect(onScan).toHaveBeenCalledOnce());
    expect(onScan).toHaveBeenCalledWith({ value: '123', format: 'CODE128', timestamp: expect.any(Date) });
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: 'environment' }, audio: false });
    fireEvent.click(view.getByRole('button', { name: 'Stop' }));
    expect(stop).toHaveBeenCalled();
    expect(view.getByRole('status').textContent).toBe('Paused');
  });
}

it('reports camera errors and allows retry', async () => {
  const { getUserMedia } = camera();
  getUserMedia.mockRejectedValueOnce(new Error('Permission denied'));
  const onError = vi.fn();
  const decoder = { detect: vi.fn().mockResolvedValue([]) };
  const view = render(<QRScanner decoder={decoder} onError={onError} />);
  await waitFor(() => expect(view.getByRole('alert').textContent).toBe('Permission denied'));
  expect(onError).toHaveBeenCalledOnce();
  fireEvent.click(view.getByRole('button', { name: 'Start QR Scanner' }));
  await waitFor(() => expect(view.getByRole('status').textContent).toBe('Scanning'));
  view.unmount();
});

it('stops a camera that resolves after unmount', async () => {
  const { getUserMedia, stream, stop } = camera();
  let resolve!: (value: typeof stream) => void;
  getUserMedia.mockReturnValueOnce(new Promise(r => { resolve = r; }));
  const view = render(<QRScanner decoder={{ detect: vi.fn() }} />);
  await waitFor(() => expect(getUserMedia).toHaveBeenCalledOnce());
  view.unmount();
  resolve(stream);
  await waitFor(() => expect(stop).toHaveBeenCalled());
});

it('uses native detection and maps barcode formats', async () => {
  camera();
  const detect = vi.fn().mockResolvedValue([{ rawValue: '123', format: 'code_128' }]);
  const construct = vi.fn();
  class Detector {
    static getSupportedFormats = async () => ['code_128'];
    constructor(options: unknown) { construct(options); }
    detect = detect;
  }
  vi.stubGlobal('BarcodeDetector', Detector);
  const onScan = vi.fn();
  render(<BarcodeScanner formats={['CODE128']} onScan={onScan} />);
  await waitFor(() => expect(onScan).toHaveBeenCalledWith({ value: '123', format: 'CODE128', timestamp: expect.any(Date) }));
  expect(construct).toHaveBeenCalledWith({ formats: ['code_128'] });
});
