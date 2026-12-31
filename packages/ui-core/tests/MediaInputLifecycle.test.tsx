import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SpeechToTextTextarea } from '../src/components/SpeechToTextTextarea/SpeechToTextTextarea';
import { FileUpload } from '../src/components/FileUpload/FileUpload';

const speechDescriptor = Object.getOwnPropertyDescriptor(window, 'SpeechRecognition');
const createDescriptor = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
const revokeDescriptor = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
function restore(object: object, key: string, descriptor?: PropertyDescriptor) {
  if (descriptor) Object.defineProperty(object, key, descriptor);
  else Reflect.deleteProperty(object, key);
}
afterEach(() => {
  cleanup();
  restore(window, 'SpeechRecognition', speechDescriptor);
  restore(URL, 'createObjectURL', createDescriptor);
  restore(URL, 'revokeObjectURL', revokeDescriptor);
});

it('accumulates dictation and stops recognition on stop and unmount', () => {
  const instances: Recognition[] = [];
  class Recognition {
    onresult: ((event: any) => void) | null = null;
    onend: (() => void) | null = null;
    onerror: ((event: any) => void) | null = null;
    start = vi.fn();
    stop = vi.fn();
    abort = vi.fn();
    constructor() { instances.push(this); }
  }
  Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: Recognition });
  const change = vi.fn();
  const view = render(<SpeechToTextTextarea label="Notes" defaultValue="Start " onChange={change} />);
  const recognition = instances[0];
  fireEvent.click(view.getByRole('button', { name: 'Start speech recognition' }));
  act(() => {
    recognition.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'one' } }] });
    recognition.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'two' } }] });
  });
  expect((view.getByLabelText('Notes') as HTMLTextAreaElement).value).toBe('Start one two ');
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ target: { value: 'Start one two ' } }));
  fireEvent.click(view.getByRole('button', { name: 'Stop speech recognition' }));
  act(() => recognition.onend?.());
  expect(recognition.stop).toHaveBeenCalledOnce();
  expect(recognition.start).toHaveBeenCalledOnce();
  view.unmount();
  expect(recognition.abort).toHaveBeenCalledOnce();
  expect(recognition.onresult).toBeNull();
});

it('hides the microphone when speech recognition is unavailable', () => {
  Reflect.deleteProperty(window, 'SpeechRecognition');
  const view = render(<SpeechToTextTextarea label="Notes" />);
  expect(view.queryByRole('button', { name: /speech recognition/ })).toBeNull();
  expect(view.getByLabelText('Notes')).toBeTruthy();
});

it('releases preview URLs on removal, setting changes and unmount', () => {
  let counter = 0;
  const create = vi.fn(() => 'blob:' + ++counter);
  const revoke = vi.fn();
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: create });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revoke });
  const view = render(<FileUpload multiple showPreview />);
  const input = view.container.querySelector('input[type=file]')!;
  fireEvent.change(input, { target: { files: [
    new File(['a'], 'a.png', { type: 'image/png' }), new File(['b'], 'b.png', { type: 'image/png' }),
  ] } });
  expect(view.getAllByRole('img')).toHaveLength(2);
  fireEvent.click(view.getByRole('button', { name: 'Remove file a.png' }));
  expect(revoke.mock.calls.map(([url]) => url)).toEqual(['blob:1', 'blob:2']);
  expect(view.getByRole('img').getAttribute('src')).toBe('blob:3');
  view.rerender(<FileUpload multiple showPreview={false} />);
  expect(revoke).toHaveBeenCalledWith('blob:3');
  view.unmount();
  expect(revoke).toHaveBeenCalledTimes(3);
});
