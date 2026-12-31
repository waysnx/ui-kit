import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { OCRScanner } from '../../ui-media/src/components/OCRScanner/OCRScanner';
import { PDFViewer } from '../../ui-files/src/components/PDFViewer/PDFViewer';

afterEach(cleanup);

it('recognizes an accepted file through the supplied provider', async () => {
  const recognize = vi.fn().mockResolvedValue('Invoice text');
  const onResult = vi.fn();
  const view = render(<OCRScanner recognize={recognize} onResult={onResult} />);
  const file = new File(['image'], 'invoice.png', { type: 'image/png' });
  fireEvent.change(view.container.querySelector('input')!, { target: { files: [file] } });
  await waitFor(() => expect(onResult).toHaveBeenCalledWith('Invoice text'));
  expect(recognize).toHaveBeenCalledWith(file, expect.any(AbortSignal));
  expect(view.getByText('Invoice text')).toBeTruthy();
});

it('rejects invalid files and missing providers without emitting results', async () => {
  const recognize = vi.fn();
  const onError = vi.fn();
  const onResult = vi.fn();
  const view = render(<OCRScanner recognize={recognize} onError={onError} onResult={onResult} maxSize={0} />);
  const input = view.container.querySelector('input')!;
  fireEvent.change(input, { target: { files: [new File(['x'], 'bad.exe')] } });
  expect(view.getByRole('alert').textContent).toContain('type');
  fireEvent.change(input, { target: { files: [new File(['x'], 'image.png')] } });
  expect(view.getByRole('alert').textContent).toContain('limit');
  view.rerender(<OCRScanner onError={onError} onResult={onResult} />);
  fireEvent.change(input, { target: { files: [new File(['x'], 'image.png')] } });
  expect(view.getByRole('alert').textContent).toContain('unavailable');
  expect(recognize).not.toHaveBeenCalled();
  expect(onResult).not.toHaveBeenCalled();
  expect(onError).toHaveBeenCalledTimes(3);
});

it('aborts pending recognition on unmount and ignores late results', async () => {
  let finish!: (text: string) => void;
  let signal!: AbortSignal;
  const recognize = vi.fn((_file: File, s: AbortSignal) => {
    signal = s;
    return new Promise<string>(resolve => { finish = resolve; });
  });
  const onResult = vi.fn();
  const view = render(<OCRScanner recognize={recognize} onResult={onResult} />);
  fireEvent.change(view.container.querySelector('input')!, { target: { files: [new File(['x'], 'image.png')] } });
  expect(view.getByRole('status')).toBeTruthy();
  view.unmount();
  expect(signal.aborted).toBe(true);
  await act(async () => finish('late'));
  expect(onResult).not.toHaveBeenCalled();
});

it('embeds a PDF with browser viewer hints and rejects unsafe sources', () => {
  const view = render(<PDFViewer src="/report.pdf" initialPage={3} showThumbnails />);
  expect(view.container.querySelector('object')?.getAttribute('data')).toBe('/report.pdf#page=3&toolbar=1&navpanes=1');
  expect(view.getByRole('link').getAttribute('href')).toBe('/report.pdf');
  view.rerender(<PDFViewer src="javascript:alert(1)" />);
  expect(view.queryByRole('link')).toBeNull();
  expect(view.getByRole('alert')).toBeTruthy();
});
