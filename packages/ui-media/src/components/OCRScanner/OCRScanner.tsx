import { useEffect, useRef, useState } from 'react';
import type { OCRScannerProps } from '../../types';

function accepts(file: File, accept: string) {
  const rules = accept.split(',').map(rule => rule.trim().toLowerCase()).filter(Boolean);
  return !rules.length || rules.some(rule => rule.startsWith('.')
    ? file.name.toLowerCase().endsWith(rule)
    : rule.endsWith('/*') ? file.type.toLowerCase().startsWith(rule.slice(0, -1)) : file.type.toLowerCase() === rule);
}

export function OCRScanner({ recognize, onResult, onError, accept = '.jpg,.jpeg,.png,.pdf', maxSize = 10, className = '' }: OCRScannerProps) {
  const input = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const callbacks = useRef({ onResult, onError });
  callbacks.current = { onResult, onError };
  const [dragging, setDragging] = useState(false);
  const [filename, setFilename] = useState('');
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    setProcessing(false);
    return () => { request.current?.abort(); request.current = null; };
  }, [recognize]);

  const processFile = async (file: File) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setFilename(file.name);
    setText(null);
    setError('');
    setProcessing(false);
    try {
      if (!accepts(file, accept)) throw new Error('File type is not accepted.');
      if (file.size > maxSize * 1024 * 1024) throw new Error(`File exceeds the ${maxSize} MB limit.`);
      if (!recognize) throw new Error('OCR is unavailable. Configure a recognition provider.');
      setProcessing(true);
      const result = await recognize(file, controller.signal);
      if (controller.signal.aborted) return;
      if (typeof result !== 'string') throw new Error('OCR returned an invalid result.');
      setText(result);
      callbacks.current.onResult?.(result);
    } catch (reason) {
      if (controller.signal.aborted) return;
      const err = reason instanceof Error ? reason : new Error('OCR failed.');
      setError(err.message);
      callbacks.current.onError?.(err);
    } finally {
      if (!controller.signal.aborted) setProcessing(false);
    }
  };

  return (
    <div className={`wx-adv-ocr ${className}`}>
      <button type="button" className="wx-adv-ocr__dropzone" style={{ borderColor: dragging ? 'var(--wx-color-primary)' : undefined }}
        onClick={() => input.current?.click()}
        onDragOver={event => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => {
          event.preventDefault(); setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) void processFile(file);
        }}>
        Upload image or PDF or drag and drop
      </button>
      <input ref={input} type="file" accept={accept} hidden onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) void processFile(file);
      }} />
      {filename && <div className="wx-adv-ocr__result">
        <div className="wx-adv-ocr__result-header">{filename}</div>
        {processing && <div role="status">Recognizing text…</div>}
        {error && <div role="alert">{error}</div>}
        {text !== null && <div className="wx-adv-ocr__result-text">{text}</div>}
        {processing && <button type="button" onClick={() => {
          request.current?.abort(); setProcessing(false);
        }}>Cancel</button>}
      </div>}
    </div>
  );
}
