import { useEffect, useRef } from 'react';
import type { SignaturePadProps } from '../../types';

export function SignaturePad({
  onSave, onClear,
  penColor = 'var(--wx-adv-signature-pen-color)',
  penWidth = 2,
  backgroundColor = 'var(--wx-adv-signature-bg)',
  width = '100%', height = 200, className = '',
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<number | null>(null);
  const empty = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      const w = Math.round(rect.width * ratio);
      const h = Math.round(rect.height * ratio);
      if (!w || !h || (canvas.width === w && canvas.height === h)) return;
      const copy = document.createElement('canvas');
      copy.width = canvas.width;
      copy.height = canvas.height;
      if (!empty.current) copy.getContext('2d')?.drawImage(canvas, 0, 0);
      canvas.width = w;
      canvas.height = h;
      if (!empty.current) canvas.getContext('2d')?.drawImage(copy, 0, 0, w, h);
    };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);
    window.addEventListener('resize', resize);
    return () => { observer?.disconnect(); window.removeEventListener('resize', resize); };
  }, []);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * e.currentTarget.width / (rect.width || 1),
      y: (e.clientY - rect.top) * e.currentTarget.height / (rect.height || 1),
    };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    if (pointer.current !== null || e.button !== 0) return;
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const { x, y } = point(e);
    const scale = e.currentTarget.width / (e.currentTarget.getBoundingClientRect().width || 1);
    ctx.strokeStyle = getComputedStyle(e.currentTarget).color;
    ctx.lineWidth = penWidth * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
    empty.current = false;
    pointer.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (pointer.current !== e.pointerId) return;
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const { x, y } = point(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function stop(e: React.PointerEvent<HTMLCanvasElement>) {
    if (pointer.current === e.pointerId) pointer.current = null;
  }

  function clear() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    pointer.current = null;
    empty.current = true;
    onClear?.();
  }

  function save() {
    const canvas = canvasRef.current;
    if (!canvas || !onSave) return;
    const output = document.createElement('canvas');
    output.width = canvas.width;
    output.height = canvas.height;
    const ctx = output.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = getComputedStyle(canvas).backgroundColor;
    ctx.fillRect(0, 0, output.width, output.height);
    ctx.drawImage(canvas, 0, 0);
    onSave({ dataUrl: output.toDataURL('image/png'), isEmpty: empty.current, timestamp: new Date() });
  }

  return (
    <div className={`wx-adv-signature-pad ${className}`}>
      <canvas ref={canvasRef} className="wx-adv-signature-pad__canvas"
        style={{ width, height, color: penColor, backgroundColor, touchAction: 'none' }}
        onPointerDown={start} onPointerMove={move} onPointerUp={stop}
        onPointerCancel={stop} onLostPointerCapture={stop}
        aria-label="Signature pad" role="img" />
      <div className="wx-adv-signature-pad__actions">
        <button className="wx-adv-signature-pad__btn" onClick={clear} type="button">Clear</button>
        <button className="wx-adv-signature-pad__btn wx-adv-signature-pad__btn--primary" onClick={save} type="button">Save Signature</button>
      </div>
    </div>
  );
}
