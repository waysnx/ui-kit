import { useEffect, useRef, useState } from 'react';
import type { BarcodeFormat, ScanResult, ScannerDecoder } from '../../types';

type NativeResult = { rawValue: string; format: string };
type NativeDetector = { detect: (video: HTMLVideoElement) => Promise<NativeResult[]> };
type DetectorConstructor = {
  new (options?: { formats: string[] }): NativeDetector;
  getSupportedFormats?: () => Promise<string[]>;
};

const nativeFormats: Partial<Record<BarcodeFormat, string>> = {
  CODE128: 'code_128', CODE39: 'code_39', EAN13: 'ean_13', EAN8: 'ean_8', UPC: 'upc_a',
};

async function nativeDecoder(kind: 'qr' | 'barcode', formats?: readonly BarcodeFormat[]): Promise<ScannerDecoder> {
  const Detector = (window as Window & { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
  if (!Detector) throw new Error('Camera decoding is unavailable. Provide a scanner decoder.');
  const supported = await Detector.getSupportedFormats?.();
  if (kind === 'barcode' && formats?.some(format => !nativeFormats[format] ||
    (supported && !supported.includes(nativeFormats[format]!)))) {
    throw new Error('Requested formats are unavailable. Provide a scanner decoder.');
  }
  const requested = kind === 'qr' ? ['qr_code'] : formats?.length
    ? formats.map(format => nativeFormats[format]).filter((format): format is string => !!format)
    : Object.values(nativeFormats).filter((format): format is string => !!format);
  const available = requested.filter(format => !supported || supported.includes(format));
  if (!available.length) throw new Error('Requested formats are unavailable. Provide a scanner decoder.');
  const detector = new Detector({ formats: available });
  return { detect: async video => (await detector.detect(video)).map(result => ({
    value: result.rawValue,
    format: Object.entries(nativeFormats).find(([, value]) => value === result.format)?.[0] ?? result.format,
  })) };
}

interface Props {
  kind: 'qr' | 'barcode';
  active?: boolean;
  className?: string;
  formats?: readonly BarcodeFormat[];
  decoder?: ScannerDecoder;
  onScan?: (result: ScanResult) => void;
  onError?: (error: Error) => void;
}

export function CameraScanner({ kind, active = true, className = '', formats, decoder, onScan, onError }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onScan, onError });
  callbacks.current = { onScan, onError };
  const [running, setRunning] = useState(active);
  const [status, setStatus] = useState(active ? 'Starting camera' : 'Paused');
  const [error, setError] = useState('');
  const formatKey = formats?.join(',') ?? '';
  useEffect(() => {
    setRunning(active);
    if (!active) { setStatus('Paused'); setError(''); }
  }, [active]);

  useEffect(() => {
    if (!running) return;
    let cancelled = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const video = videoRef.current;
    const stop = () => {
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
      stream = undefined;
      if (video) video.srcObject = null;
    };
    const fail = (reason: unknown) => {
      if (cancelled) return;
      stop();
      const err = reason instanceof Error ? reason : new Error('Scanner failed');
      setError(err.message);
      setStatus('Scanner unavailable');
      setRunning(false);
      callbacks.current.onError?.(err);
    };
    setError('');
    setStatus('Starting camera');
    void (async () => {
      if (!video || !navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is unavailable.');
      const engine = decoder ?? await nativeDecoder(kind, formatKey ? formatKey.split(',') as BarcodeFormat[] : undefined);
      if (cancelled) return;
      const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (cancelled) { camera.getTracks().forEach(track => track.stop()); return; }
      stream = camera;
      video.srcObject = camera;
      await video.play();
      if (cancelled) return;
      setStatus('Scanning');
      let last = '';
      const scan = async () => {
        if (cancelled) return;
        try {
          if (video.readyState >= 2) {
            const results = await engine.detect(video, formatKey ? formatKey.split(',') as BarcodeFormat[] : undefined);
            if (cancelled) return;
            const result = results.find(item => item.value && item.format);
            const key = result ? `${result.format}:${result.value}` : '';
            if (result && key !== last) callbacks.current.onScan?.({ ...result, timestamp: new Date() });
            last = key;
          }
          if (!cancelled) timer = setTimeout(() => void scan(), 150);
        } catch (err) { fail(err); }
      };
      void scan();
    })().catch(fail);
    return () => { cancelled = true; stop(); };
  }, [running, kind, decoder, formatKey]);

  const label = kind === 'qr' ? 'QR Scanner' : 'Barcode Scanner';
  return (
    <div className={`wx-adv-scanner ${className}`} role="region" aria-label={label}>
      <div className="wx-adv-scanner__viewport" style={{ position: 'relative' }}>
        <video ref={videoRef} muted playsInline aria-label="Camera preview" style={{ width: '100%', height: '100%', objectFit: 'cover', display: running ? 'block' : 'none' }} />
        {!running && <span>{error || 'Scanner paused'}</span>}
        {running && <div className="wx-adv-scanner__overlay" aria-hidden="true" style={{ pointerEvents: 'none' }}><div className="wx-adv-scanner__frame" /></div>}
      </div>
      <button className="wx-adv-scanner__button" type="button" onClick={() => {
        setError('');
        setStatus(running ? 'Paused' : 'Starting camera');
        setRunning(value => !value);
      }}>{running ? 'Stop' : `Start ${label}`}</button>
      <div className="wx-adv-scanner__status" role="status">{status}</div>
      {error && <div role="alert">{error}</div>}
    </div>
  );
}
