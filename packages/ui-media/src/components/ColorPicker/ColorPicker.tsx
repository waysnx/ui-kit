import { useState, useRef, useCallback, useEffect } from 'react';
import type { ColorPickerProps } from '../../types';

const DEFAULT_SWATCHES = [
  '#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6',
  '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b',
];

// ─── Color conversion helpers ─────────────────────────────────────────────

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function isValidHex(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(hex);
}

// ─── Picker UI Component ──────────────────────────────────────────────────

interface PickerUIProps {
  pickerRef: React.RefObject<HTMLDivElement | null>;
  spectrumRef: React.RefObject<HTMLDivElement | null>;
  hueRef: React.RefObject<HTMLDivElement | null>;
  inline: boolean;
  isOpen: boolean;
  className: string;
  pureHueColor: string;
  spectrumCursorX: string;
  spectrumCursorY: string;
  hueCursorX: string;
  currentHex: string;
  hexInput: string;
  handleHexInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleHexInputBlur: () => void;
  showSwatches: boolean;
  swatches: string[];
  onSpectrumMouseDown: (e: React.MouseEvent) => void;
  onHueMouseDown: (e: React.MouseEvent) => void;
  onSwatchClick: (swatch: string) => void;
}

function PickerUI({
  pickerRef,
  spectrumRef,
  hueRef,
  inline,
  isOpen,
  className,
  pureHueColor,
  spectrumCursorX,
  spectrumCursorY,
  hueCursorX,
  currentHex,
  hexInput,
  handleHexInput,
  handleHexInputBlur,
  showSwatches,
  swatches,
  onSpectrumMouseDown,
  onHueMouseDown,
  onSwatchClick,
}: PickerUIProps) {
  return (
    <div
      ref={pickerRef}
      className={`wx-adv-color-picker ${!inline && isOpen ? 'wx-adv-color-picker--modal' : ''} ${className}`}
    >
      {/* Spectrum */}
      <div
        ref={spectrumRef}
        className="wx-adv-color-picker__spectrum"
        style={{
          background: `linear-gradient(to bottom, transparent, #000),
                       linear-gradient(to right, #fff, ${pureHueColor})`,
          cursor: 'crosshair',
          position: 'relative',
          userSelect: 'none',
        }}
        onMouseDown={onSpectrumMouseDown}
      >
        {/* Cursor dot */}
        <div style={{
          position: 'absolute',
          left: spectrumCursorX,
          top: spectrumCursorY,
          width: 14,
          height: 14,
          borderRadius: '50%',
          border: '2px solid #fff',
          boxShadow: '0 0 0 1px rgba(0,0,0,0.4)',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
          background: currentHex,
        }} />
      </div>

      {/* Hue slider */}
      <div
        ref={hueRef}
        className="wx-adv-color-picker__hue"
        style={{
          background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
          position: 'relative',
          cursor: 'ew-resize',
          userSelect: 'none',
        }}
        onMouseDown={onHueMouseDown}
      >
        {/* Hue cursor */}
        <div style={{
          position: 'absolute',
          left: hueCursorX,
          top: '50%',
          width: 14,
          height: 14,
          borderRadius: '50%',
          border: '2px solid #fff',
          boxShadow: '0 0 0 1px rgba(0,0,0,0.4)',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
          background: pureHueColor,
        }} />
      </div>

      {/* Input row */}
      <div className="wx-adv-color-picker__input-row">
        <div className="wx-adv-color-picker__preview" style={{ background: currentHex }} />
        <input
          className="wx-adv-color-picker__hex-input"
          type="text"
          value={hexInput}
          onChange={handleHexInput}
          onBlur={handleHexInputBlur}
          aria-label="Hex color value"
          maxLength={7}
        />
      </div>

      {/* Swatches */}
      {showSwatches && (
        <div className="wx-adv-color-picker__swatches">
          {swatches.map((swatch) => (
            <button
              key={swatch}
              className={`wx-adv-color-picker__swatch ${currentHex.toLowerCase() === swatch.toLowerCase() ? 'wx-adv-color-picker__swatch--active' : ''}`}
              style={{ background: swatch }}
              onClick={() => onSwatchClick(swatch)}
              aria-label={`Select color ${swatch}`}
              type="button"
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * ColorPicker — Color selection tool with spectrum, hue slider, and swatches.
 *
 * **Display Modes:**
 * - **Modal** (`inline={false}`, default): Compact trigger with colored preview + read-only hex input. Opens modal on click.
 * - **Inline** (`inline={true}`): Always-visible picker in page flow. Editable hex input with focus retention during typing.
 *
 * **Props:**
 * - `value`: Initial color as hex string (`#RRGGBB`). Default: `#3b82f6`
 * - `onChange`: Callback fired when color changes; receives hex string.
 * - `showSwatches`: Show/hide preset color swatches. Default: `true`
 * - `swatches`: Array of hex color strings for swatches. Default: 10-color Tailwind palette
 * - `inline`: Display mode. `true` = always visible, `false` = modal (default)
 * - `className`: Additional CSS classes for root element
 * - `showAlpha`: *Future feature* — Alpha channel support (not yet implemented)
 * - `format`: *Future feature* — Output format; only `'hex'` is currently supported
 *
 * **Styling:**
 * Uses UI-Core CSS tokens (--wx-color-surface, --wx-color-border, etc.) with fallback values.
 * Override tokens in your app CSS for full customization.
 * Font uses `font-family: inherit`.
 *
 * **Interaction:**
 * - **Spectrum**: Click/drag white circle to adjust saturation & lightness
 * - **Hue**: Click/drag to adjust hue
 * - **Swatches**: Click to select preset color
 * - **Hex Input** (inline): Type hex values; retains focus during typing
 * - **Escape** (modal): Close picker
 * - **Click outside** (modal): Close picker
 *
 * **Selector Circle:** Clamped to [3.5%, 96.5%] bounds; always fully visible within spectrum area.
 *
 * @example
 * // Modal mode (default)
 * <ColorPicker value="#3b82f6" onChange={(color) => console.log(color)} />
 *
 * @example
 * // Inline mode
 * <ColorPicker value="#ef4444" inline={true} showSwatches={true} />
 */
export function ColorPicker({
  value = '#3b82f6',
  onChange,
  showAlpha: _showAlpha = false,
  showSwatches = true,
  swatches = DEFAULT_SWATCHES,
  inline = false,
  className = '',
}: ColorPickerProps) {
  const [hsl, setHsl] = useState<[number, number, number]>(() => {
    return isValidHex(value) ? hexToHsl(value) : [220, 90, 56];
  });
  const [hexInput, setHexInput] = useState(value);
  const [isOpen, setIsOpen] = useState(inline); // Modal state
  const spectrumRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null); // For click-outside detection
  const wrapperRef = useRef<HTMLDivElement>(null); // For modal wrapper
  const draggingSpectrum = useRef(false);
  const draggingHue = useRef(false);
  const isUserTyping = useRef(false); // Track if user is typing in hex input

  const [h, s, l] = hsl;
  const currentHex = isValidHex(hexInput) ? hexInput : hslToHex(h, s, l);

  // Sync hex input when hsl changes (but NOT when user is typing)
  useEffect(() => {
    // Only update hexInput from HSL if user is NOT actively typing
    if (!isUserTyping.current) {
      const hex = hslToHex(h, s, l);
      setHexInput(hex);
      onChange?.(hex);
    }
  }, [h, s, l]);

  // ── Spectrum drag ────────────────────────────────────────────────────────

  const updateFromSpectrum = useCallback((clientX: number, clientY: number) => {
    const el = spectrumRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    // x = saturation, y = lightness inverse
    const newS = Math.round(x * 100);
    const newL = Math.round((1 - y) * 50); // 0–50 range
    setHsl([h, newS, Math.max(1, newL)]);
  }, [h]);

  const onSpectrumMouseDown = useCallback((e: React.MouseEvent) => {
    draggingSpectrum.current = true;
    updateFromSpectrum(e.clientX, e.clientY);
  }, [updateFromSpectrum]);

  // ── Hue drag ─────────────────────────────────────────────────────────────

  const updateFromHue = useCallback((clientX: number) => {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setHsl([Math.round(x * 360), s, l]);
  }, [s, l]);

  const onHueMouseDown = useCallback((e: React.MouseEvent) => {
    draggingHue.current = true;
    updateFromHue(e.clientX);
  }, [updateFromHue]);

  // ── Global mouse events ───────────────────────────────────────────────────

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (draggingSpectrum.current) updateFromSpectrum(e.clientX, e.clientY);
      if (draggingHue.current) updateFromHue(e.clientX);
    };
    const onMouseUp = () => {
      draggingSpectrum.current = false;
      draggingHue.current = false;
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [updateFromSpectrum, updateFromHue]);

  // ── Click-outside & Escape handling (modal mode only) ──────────────────────

  useEffect(() => {
    if (inline || !isOpen) return; // Only in modal mode when open

    const handleClickOutside = (e: MouseEvent) => {
      // Don't close if we're dragging on the spectrum or hue slider
      if (draggingSpectrum.current || draggingHue.current) return;

      // Check if click is on the trigger (wrapper) or picker
      const wrapper = wrapperRef.current;
      const picker = pickerRef.current;
      
      if (wrapper && wrapper.contains(e.target as Node)) return; // Click on trigger/wrapper
      if (picker && picker.contains(e.target as Node)) return; // Click on picker
      
      // Click is outside both trigger and picker
      setIsOpen(false);
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [inline, isOpen]);

  // ── Hex input ─────────────────────────────────────────────────────────────

  const handleHexInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    isUserTyping.current = true; // Mark that user is typing
    
    setHexInput(v);
    
    // If the input is a valid hex, update the HSL picker
    if (isValidHex(v)) {
      const newHsl = hexToHsl(v);
      setHsl(newHsl);
      onChange?.(v);
      isUserTyping.current = false; // Reset after valid input
    }
    // If invalid, leave HSL unchanged so user can continue typing
  }, [onChange]);

  const handleHexInputBlur = useCallback(() => {
    isUserTyping.current = false; // Reset when input loses focus
  }, []);

  const handleSwatchClick = useCallback((swatch: string) => {
    if (isValidHex(swatch)) {
      setHsl(hexToHsl(swatch));
      setHexInput(swatch);
      onChange?.(swatch);
      if (!inline) setIsOpen(false); // Close modal after selection
    }
  }, [inline, onChange]);

  // ── Cursor positions ─────────────────────────────────────────────────────
  // Cursor is 14px diameter (7px radius) with transform: translate(-50%, -50%)
  // To keep it fully visible, we need to clamp positions with 7px margin
  // Position range: [3.5%, 96.5%] keeps the circle fully within [0%, 100%] bounds
  
  const spectrumCursorX = `${Math.max(3.5, Math.min(96.5, s))}%`;
  const spectrumCursorY = `${Math.max(3.5, Math.min(96.5, 100 - (l / 50) * 100))}%`;
  const hueCursorX = `${Math.max(3.5, Math.min(96.5, (h / 360) * 100))}%`;
  const pureHueColor = hslToHex(h, 100, 50);



  // ── Render: Modal or Inline ─────────────────────────────────────────────

  if (!inline) {
    // Modal mode: Show trigger input + preview + picker modal
    return (
      <div className={`wx-adv-color-picker-wrapper ${className}`} ref={wrapperRef}>
        {/* Trigger: preview square + input field */}
        <div className="wx-adv-color-picker__trigger-wrapper">
          {/* Preview square (outside input) */}
          <div
            className="wx-adv-color-picker__trigger-preview"
            style={{ background: currentHex }}
            onClick={() => setIsOpen(!isOpen)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsOpen(!isOpen);
              }
            }}
          />
          {/* Input field (hex code only) */}
          <input
            className="wx-adv-color-picker__trigger-input"
            type="text"
            readOnly
            value={currentHex}
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Open color picker"
          />
        </div>

        {/* Modal backdrop + picker (conditionally rendered) */}
        {isOpen && (
          <>
            <div className="wx-adv-color-picker__backdrop" onClick={() => setIsOpen(false)} />
            <div className="wx-adv-color-picker__modal-wrapper">
              <PickerUI
                pickerRef={pickerRef}
                spectrumRef={spectrumRef}
                hueRef={hueRef}
                inline={inline}
                isOpen={isOpen}
                className={className}
                pureHueColor={pureHueColor}
                spectrumCursorX={spectrumCursorX}
                spectrumCursorY={spectrumCursorY}
                hueCursorX={hueCursorX}
                currentHex={currentHex}
                hexInput={hexInput}
                handleHexInput={handleHexInput}
                handleHexInputBlur={handleHexInputBlur}
                showSwatches={showSwatches}
                swatches={swatches}
                onSpectrumMouseDown={onSpectrumMouseDown}
                onHueMouseDown={onHueMouseDown}
                onSwatchClick={handleSwatchClick}
              />
            </div>
          </>
        )}
      </div>
    );
  }

  // Inline mode: Always show picker
  return (
    <PickerUI
      pickerRef={pickerRef}
      spectrumRef={spectrumRef}
      hueRef={hueRef}
      inline={inline}
      isOpen={isOpen}
      className={className}
      pureHueColor={pureHueColor}
      spectrumCursorX={spectrumCursorX}
      spectrumCursorY={spectrumCursorY}
      hueCursorX={hueCursorX}
      currentHex={currentHex}
      hexInput={hexInput}
      handleHexInput={handleHexInput}
      handleHexInputBlur={handleHexInputBlur}
      showSwatches={showSwatches}
      swatches={swatches}
      onSpectrumMouseDown={onSpectrumMouseDown}
      onHueMouseDown={onHueMouseDown}
      onSwatchClick={handleSwatchClick}
    />
  );
}
