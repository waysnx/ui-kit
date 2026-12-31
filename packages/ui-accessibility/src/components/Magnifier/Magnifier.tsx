import React, { useEffect, useRef, useState } from 'react';
import { useAccessibility } from '../../hooks/useAccessibility';
import './Magnifier.css';

type CaretDocument = Document & {
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
};

interface LensContent {
  text: string;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  font: string;
  color: string;
}

const ZOOM = 2;

/** A pointer-following lens for text under the cursor. */
export const Magnifier: React.FC = () => {
  const { settings } = useAccessibility();
  const [content, setContent] = useState<LensContent | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!settings.magnifier || typeof window === 'undefined') {
      setContent(null);
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const point = pointer.current;
      if (!point) return;
      const doc = document as CaretDocument;
      const caret = doc.caretPositionFromPoint?.(point.x, point.y);
      const range = caret ? document.createRange() : doc.caretRangeFromPoint?.(point.x, point.y);
      if (caret && range) range.setStart(caret.offsetNode, caret.offset);
      const node = range?.startContainer;
      const parent = node?.parentElement;
      if (!node || node.nodeType !== Node.TEXT_NODE || !parent || !node.textContent?.trim()
        || parent.closest('script, style, input, textarea, [aria-hidden="true"], .wx-magnifier')) {
        setContent(null);
        return;
      }
      range!.selectNodeContents(node);
      const rect = range!.getBoundingClientRect();
      if (!rect.width || !rect.height || point.x < rect.left || point.x > rect.right
        || point.y < rect.top || point.y > rect.bottom) {
        setContent(null);
        return;
      }
      const style = window.getComputedStyle(parent);
      setContent({
        text: node.textContent,
        x: point.x, y: point.y,
        offsetX: (point.x - rect.left) * ZOOM,
        offsetY: (point.y - rect.top) * ZOOM,
        font: style.font || `${style.fontSize} ${style.fontFamily}`,
        color: style.color,
      });
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const move = (event: MouseEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
      schedule();
    };
    const leave = () => {
      pointer.current = null;
      setContent(null);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseleave', leave);
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseleave', leave);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
      pointer.current = null;
    };
  }, [settings.magnifier]);

  if (!settings.magnifier || !content) return null;

  return (
    <div className="wx-magnifier wx-magnifier-visible" aria-hidden="true"
      style={{ left: content.x, top: content.y, transform: 'translate(-50%, -50%)' }}>
      <div className="wx-magnifier-content" style={{
        font: content.font, color: content.color, whiteSpace: 'pre',
        transform: `translate(calc(var(--wx-lens-size, 150px) / 2 - ${content.offsetX}px), calc(var(--wx-lens-size, 150px) / 2 - ${content.offsetY}px)) scale(${ZOOM})`,
      }}>{content.text}</div>
    </div>
  );
};

Magnifier.displayName = 'Magnifier';
