import { useState, useRef, useCallback, useEffect } from 'react';
import type { ColorPickerProps, ColorFormat } from '../../types';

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

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

function hslToHsv(h: number, s: number, l: number): [number, number, number] {
  const v = l + (s * Math.min(l, 100 - l)) / 100;
  const sv = v === 0 ? 0 : 2 * (1 - l / v) * 100;
  return [Math.round(h), Math.round(sv), Math.round(v)];
}

function hsvToHsl(h: number, s: number, v: number): [number, number, number] {
  const l = (v / 100) * (1 - (s / 100) / 2);
  const sl = l === 0 || l === 1 ? 0 : ((v / 100 - l) / Math.min(l, 1 - l)) * 100;
  return [Math.round(h), Math.round(sl), Math.round(l)];
}

/**
 * Parse any color format to hex.
 * Supports: hex, rgb, rgba, hsl, hsla, hsv, hsva
 */
function parseColorToHex(color: string): string | null {
  color = color.trim();
  
  if (/^#[0-9A-Fa-f]{6}$/.test(color)) {
    return color.toUpperCase();
  }
  
  const rgbMatch = color.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*[\d.]+)?\s*\)$/i);
  if (rgbMatch) {
    return rgbToHex(parseInt(rgbMatch[1]), parseInt(rgbMatch[2]), parseInt(rgbMatch[3]));
  }
  
  const hslMatch = color.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%?\s*,\s*(\d+)%?\s*(?:,\s*[\d.]+)?\s*\)$/i);
  if (hslMatch) {
    return hslToHex(parseInt(hslMatch[1]), parseInt(hslMatch[2]), parseInt(hslMatch[3]));
  }
  
  const hsvMatch = color.match(/^hsva?\s*\(\s*(\d+)\s*,\s*(\d+)%?\s*,\s*(\d+)%?\s*(?:,\s*[\d.]+)?\s*\)$/i);
  if (hsvMatch) {
    const [h, s, v] = [parseInt(hsvMatch[1]), parseInt(hsvMatch[2]), parseInt(hsvMatch[3])];
    const [hl, sl, ll] = hsvToHsl(h, s, v);
    return hslToHex(hl, sl, ll);
  }
  
  return null;
}

/**
 * Extract alpha value from any color format.
 * Returns 0–100 percentage.
 */
function parseAlpha(color: string): number {
  color = color.trim();
  
  const rgbaMatch = color.match(/^rgba\s*\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)$/i);
  if (rgbaMatch) {
    const a = parseFloat(rgbaMatch[1]);
    return Math.round(Math.max(0, Math.min(1, a)) * 100);
  }
  
  const hslaMatch = color.match(/^hsla\s*\(\s*\d+\s*,\s*\d+%?\s*,\s*\d+%?\s*,\s*([\d.]+)\s*\)$/i);
  if (hslaMatch) {
    const a = parseFloat(hslaMatch[1]);
    return Math.round(Math.max(0, Math.min(1, a)) * 100);
  }
  
  const hsvaMatch = color.match(/^hsva\s*\(\s*\d+\s*,\s*\d+%?\s*,\s*\d+%?\s*,\s*([\d.]+)\s*\)$/i);
  if (hsvaMatch) {
    const a = parseFloat(hsvaMatch[1]);
    return Math.round(Math.max(0, Math.min(1, a)) * 100);
  }
  
  return 100;
}

/**
 * Format a hex color to the specified format.
 * Alpha is specified as 0–100 percentage.
 */
function formatColor(hex: string, format: ColorFormat, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  const [h, s, l] = hexToHsl(hex);
  const [hv, sv, v] = hslToHsv(h, s, l);
  const alphaVal = (alpha / 100).toFixed(2);
  
  switch (format) {
    case 'hex':
      return hex;
    case 'rgb':
      return `rgb(${r}, ${g}, ${b})`;
    case 'rgba':
      return `rgba(${r}, ${g}, ${b}, ${alphaVal})`;
    case 'hsl':
      return `hsl(${h}, ${s}%, ${l}%)`;
    case 'hsla':
      return `hsla(${h}, ${s}%, ${l}%, ${alphaVal})`;
    case 'hsv':
      return `hsv(${hv}, ${sv}%, ${v}%)`;
    case 'hsva':
      return `hsva(${hv}, ${sv}%, ${v}%, ${alphaVal})`;
    default:
      return hex;
  }
}

function isValidHex(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(hex);
}

/**
 * Determine if a format supports alpha.
 */
function formatSupportsAlpha(format: ColorFormat): boolean {
  return format === 'rgba' || format === 'hsla' || format === 'hsva';
}

/**
 * Ensure the given format is supported or return a safe fallback.
 */
function getSafeFormat(format: ColorFormat | undefined, supportedFormats: ColorFormat[]): ColorFormat {
  if (!supportedFormats || supportedFormats.length === 0) {
    return 'hex';
  }
  if (format && supportedFormats.includes(format)) {
    return format;
  }
  return supportedFormats[0];
}

// ─── Main ColorPicker Component ───────────────────────────────────────────

const DEFAULT_FORMATS: ColorFormat[] = ['hex', 'rgb', 'rgba'];

export function ColorPicker({
  value = '#3b82f6',
  onChange,
  formats,
  defaultFormat,
  presets,
  recentColors,
  inline = false,
  className = '',
  disabled = false,
  ariaLabel = 'Open color picker',
}: ColorPickerProps) {
  // Use DEFAULT_FORMATS if not provided; allows easy override
  const supportedFormats = formats || DEFAULT_FORMATS;
  
  // Determine the actual format to use
  const selectedFormat = getSafeFormat(defaultFormat, supportedFormats);
  const showFormatDropdown = supportedFormats.length > 1;

  // Parse initial values
  const initialHex = parseColorToHex(value) || '#3b82f6';
  const initialAlpha = parseAlpha(value);
  
  // State
  const [hsl, setHsl] = useState<[number, number, number]>(() => 
    isValidHex(initialHex) ? hexToHsl(initialHex) : [220, 90, 56]
  );
  const [alpha, setAlpha] = useState(initialAlpha);
  const [format, setFormat] = useState<ColorFormat>(selectedFormat);
  const [colorInput, setColorInput] = useState(value);
  const [isOpen, setIsOpen] = useState(inline);
  
  // Refs
  const spectrumRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const alphaRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  
  const draggingSpectrum = useRef(false);
  const draggingHue = useRef(false);
  const draggingAlpha = useRef(false);
  const isUserTyping = useRef(false);
  const lastEmittedValueRef = useRef<string>('');

  const [h, s, l] = hsl;
  const currentHex = isValidHex(colorInput) ? colorInput : hslToHex(h, s, l);
  const showAlpha = formatSupportsAlpha(format);
  
  // ── Emit color changes ──────────────────────────────────────────────────

  useEffect(() => {
    if (!isUserTyping.current) {
      const hex = hslToHex(h, s, l);
      setColorInput(hex);
      const formatted = formatColor(hex, format, alpha);
      
      // Only call onChange if the value actually changed
      if (formatted !== lastEmittedValueRef.current) {
        lastEmittedValueRef.current = formatted;
        onChange?.(formatted);
      }
    }
  }, [h, s, l, alpha, format, onChange]);

  // ── Spectrum (saturation/lightness) interaction ─────────────────────────

  const updateFromSpectrum = useCallback((clientX: number, clientY: number) => {
    const el = spectrumRef.current;
    if (!el || disabled) return;
    
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    
    const newS = Math.round(x * 100);
    const newL = Math.round((1 - y) * 50);
    setHsl([h, newS, Math.max(1, newL)]);
  }, [h, disabled]);

  const handleSpectrumMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled) return;
    draggingSpectrum.current = true;
    updateFromSpectrum(e.clientX, e.clientY);
  }, [updateFromSpectrum, disabled]);

  // ── Hue slider interaction ──────────────────────────────────────────────

  const updateFromHue = useCallback((clientX: number) => {
    const el = hueRef.current;
    if (!el || disabled) return;
    
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setHsl([Math.round(x * 360), s, l]);
  }, [s, l, disabled]);

  const handleHueMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled) return;
    draggingHue.current = true;
    updateFromHue(e.clientX);
  }, [updateFromHue, disabled]);

  // ── Alpha slider interaction ────────────────────────────────────────────

  const updateFromAlpha = useCallback((clientX: number) => {
    const el = alphaRef.current;
    if (!el || disabled) return;
    
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setAlpha(Math.round(x * 100));
  }, [disabled]);

  const handleAlphaMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled) return;
    draggingAlpha.current = true;
    updateFromAlpha(e.clientX);
  }, [updateFromAlpha, disabled]);

  // ── Global mouse tracking ───────────────────────────────────────────────

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (draggingSpectrum.current) updateFromSpectrum(e.clientX, e.clientY);
      if (draggingHue.current) updateFromHue(e.clientX);
      if (draggingAlpha.current) updateFromAlpha(e.clientX);
    };

    const handleMouseUp = () => {
      draggingSpectrum.current = false;
      draggingHue.current = false;
      draggingAlpha.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [updateFromSpectrum, updateFromHue, updateFromAlpha]);

  // ── Modal interactions ──────────────────────────────────────────────────

  useEffect(() => {
    if (inline || !isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (draggingSpectrum.current || draggingHue.current || draggingAlpha.current) return;
      
      const target = e.target as Node;
      if (wrapperRef.current?.contains(target)) return;
      if (pickerRef.current?.contains(target)) return;
      
      setIsOpen(false);
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [inline, isOpen]);

  // ── Input handling ──────────────────────────────────────────────────────

  const handleColorInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    isUserTyping.current = true;
    setColorInput(v);
    
    const hex = parseColorToHex(v);
    if (hex) {
      setHsl(hexToHsl(hex));
      const newAlpha = parseAlpha(v);
      setAlpha(newAlpha);
      onChange?.(v);
      isUserTyping.current = false;
    }
  }, [onChange]);

  const handleColorInputBlur = useCallback(() => {
    isUserTyping.current = false;
    const formatted = formatColor(currentHex, format, alpha);
    setColorInput(formatted);
  }, [currentHex, format, alpha]);

  // ── Preset/recent color selection ───────────────────────────────────────

  const handleSwatchClick = useCallback((swatch: string) => {
    if (disabled) return;
    const hex = parseColorToHex(swatch);
    if (!hex) return;
    
    setHsl(hexToHsl(hex));
    const newAlpha = parseAlpha(swatch);
    setAlpha(newAlpha);
    
    const formatted = formatColor(hex, format, newAlpha);
    setColorInput(formatted);
    onChange?.(formatted);
    
    if (!inline) setIsOpen(false);
  }, [format, onChange, inline, disabled]);

  // ── Format change ───────────────────────────────────────────────────────

  const handleFormatChange = useCallback((newFormat: ColorFormat) => {
    setFormat(newFormat);
    // Reset alpha to 100 if switching to a non-alpha format
    if (!formatSupportsAlpha(newFormat) && alpha !== 100) {
      setAlpha(100);
    }
  }, [alpha]);

  // ── Render helpers ──────────────────────────────────────────────────────

  const spectrumCursorX = `${Math.max(3.5, Math.min(96.5, s))}%`;
  const spectrumCursorY = `${Math.max(3.5, Math.min(96.5, 100 - (l / 50) * 100))}%`;
  const hueCursorX = `${Math.max(3.5, Math.min(96.5, (h / 360) * 100))}%`;
  const alphaCursorX = `${Math.max(3.5, Math.min(96.5, alpha))}%`;
  const pureHueColor = hslToHex(h, 100, 50);

  // ── Picker UI ───────────────────────────────────────────────────────────

  const pickerUI = (
    <div
      ref={pickerRef}
      className={`wx-color-picker ${className}`}
    >
      {/* Spectrum area */}
      <div
        ref={spectrumRef}
        className="wx-color-picker__spectrum"
        style={{
          background: `linear-gradient(to bottom, transparent, #000),
                       linear-gradient(to right, #fff, ${pureHueColor})`,
          cursor: 'crosshair',
          position: 'relative',
          userSelect: 'none',
          height: '150px',
          borderRadius: '4px',
        }}
        onMouseDown={handleSpectrumMouseDown}
      >
        <div
          style={{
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
          }}
        />
      </div>

      {/* Hue slider */}
      <div
        ref={hueRef}
        className="wx-color-picker__hue"
        style={{
          background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
          position: 'relative',
          cursor: 'ew-resize',
          userSelect: 'none',
          height: '12px',
          marginTop: '8px',
          borderRadius: '4px',
        }}
        onMouseDown={handleHueMouseDown}
      >
        <div
          style={{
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
          }}
        />
      </div>

      {/* Alpha slider (conditional) */}
      {showAlpha && (
        <div
          ref={alphaRef}
          className="wx-color-picker__alpha"
          style={{
            background: `linear-gradient(to right, 
              ${currentHex}00, 
              ${currentHex}ff)`,
            position: 'relative',
            cursor: 'ew-resize',
            userSelect: 'none',
            height: '12px',
            marginTop: '8px',
            borderRadius: '4px',
          }}
          onMouseDown={handleAlphaMouseDown}
        >
          <div
            style={{
              position: 'absolute',
              left: alphaCursorX,
              top: '50%',
              width: 14,
              height: 14,
              borderRadius: '50%',
              border: '2px solid #fff',
              boxShadow: '0 0 0 1px rgba(0,0,0,0.4)',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              background: '#fff',
            }}
          />
        </div>
      )}

      {/* Input and controls row */}
      <div className="wx-color-picker__controls" style={{ marginTop: '8px', display: 'flex', gap: '4px' }}>
        <div
          className="wx-color-picker__preview"
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '4px',
            background: currentHex,
            opacity: alpha / 100,
            border: '1px solid #ccc',
            flexShrink: 0,
          }}
        />
        <input
          className="wx-color-picker__input"
          type="text"
          value={colorInput}
          onChange={handleColorInput}
          onBlur={handleColorInputBlur}
          disabled={disabled}
          placeholder={format === 'hex' ? '#RRGGBB' : format}
          style={{
            flex: 1,
            padding: '8px',
            border: '1px solid #ccc',
            borderRadius: '4px',
            fontFamily: 'monospace',
          }}
        />
      </div>

      {/* Format dropdown (conditional) */}
      {showFormatDropdown && (
        <div style={{ marginTop: '8px' }}>
          <select
            className="wx-color-picker__format-select"
            value={format}
            onChange={(e) => handleFormatChange(e.target.value as ColorFormat)}
            disabled={disabled}
            style={{
              width: '100%',
              padding: '6px',
              border: '1px solid #ccc',
              borderRadius: '4px',
            }}
          >
            {supportedFormats.map((fmt) => (
              <option key={fmt} value={fmt}>
                {fmt.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Presets */}
      {presets && presets.length > 0 && (
        <div style={{ marginTop: '8px' }}>
          <label style={{ fontSize: '12px', display: 'block', marginBottom: '4px' }}>Presets</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 24px)', gap: '4px' }}>
            {presets.map((preset) => (
              <button
                key={preset}
                className="wx-color-picker__swatch"
                style={{
                  width: '24px',
                  height: '24px',
                  background: preset,
                  border: currentHex.toLowerCase() === (parseColorToHex(preset) || preset).toLowerCase() ? '2px solid #000' : '1px solid #ccc',
                  borderRadius: '4px',
                  cursor: disabled ? 'default' : 'pointer',
                  padding: 0,
                }}
                onClick={() => handleSwatchClick(preset)}
                disabled={disabled}
                title={preset}
                type="button"
              />
            ))}
          </div>
        </div>
      )}

      {/* Recent colors */}
      {recentColors && recentColors.length > 0 && (
        <div style={{ marginTop: '8px' }}>
          <label style={{ fontSize: '12px', display: 'block', marginBottom: '4px' }}>Recent</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 24px)', gap: '4px' }}>
            {recentColors.map((color) => (
              <button
                key={color}
                className="wx-color-picker__swatch"
                style={{
                  width: '24px',
                  height: '24px',
                  background: color,
                  border: currentHex.toLowerCase() === (parseColorToHex(color) || color).toLowerCase() ? '2px solid #000' : '1px solid #ccc',
                  borderRadius: '4px',
                  cursor: disabled ? 'default' : 'pointer',
                  padding: 0,
                }}
                onClick={() => handleSwatchClick(color)}
                disabled={disabled}
                title={color}
                type="button"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // ── Modal or inline rendering ───────────────────────────────────────────

  if (inline) {
    return pickerUI;
  }

  // Modal mode
  return (
    <div className={`wx-color-picker-wrapper ${className}`} ref={wrapperRef}>
      {/* Trigger button */}
      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
        <div
          className="wx-color-picker__trigger-preview"
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '4px',
            background: currentHex,
            opacity: alpha / 100,
            border: '1px solid #ccc',
            cursor: disabled ? 'default' : 'pointer',
          }}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          role="button"
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setIsOpen(!isOpen);
            }
          }}
          aria-label={ariaLabel}
        />
        <input
          className="wx-color-picker__trigger-input"
          type="text"
          readOnly
          disabled={disabled}
          value={formatColor(currentHex, format, alpha)}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          style={{
            flex: 1,
            padding: '6px 8px',
            border: '1px solid #ccc',
            borderRadius: '4px',
            fontFamily: 'monospace',
            cursor: disabled ? 'default' : 'pointer',
          }}
        />
      </div>

      {/* Modal picker */}
      {isOpen && !disabled && (
        <>
          <div
            className="wx-color-picker__backdrop"
            onClick={() => setIsOpen(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 999,
            }}
          />
          <div
            className="wx-color-picker__modal"
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 1000,
              background: '#fff',
              padding: '16px',
              borderRadius: '8px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
              minWidth: '300px',
            }}
          >
            {pickerUI}
          </div>
        </>
      )}
    </div>
  );
}
