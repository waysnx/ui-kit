import { useState, useRef, useCallback, useEffect, useId } from 'react';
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
  return [Math.round(h), Math.round(sl), Math.round(l * 100)];
}

/**
 * Hex -> HSV without intermediate rounding (h 0-360, s/v 0-100).
 * Used for the spectrum, whose gradient is an HSV saturation/value plane.
 */
function hexToHsv(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d !== 0) {
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, max === 0 ? 0 : (d / max) * 100, max * 100];
}

/** HSV (h 0-360, s/v 0-100) -> hex. */
function hsvToHex(h: number, s: number, v: number): string {
  const sv = s / 100;
  const vv = v / 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return (vv - vv * sv * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return rgbToHex(f(5), f(3), f(1));
}

/**
 * HSV for a newly chosen hex color. White, black and grays have no hue (and
 * black has no saturation), so the previous values are kept instead of
 * jumping the hue slider back to 0.
 */
function hsvFromHex(hex: string, prev: [number, number, number]): [number, number, number] {
  const [h, s, v] = hexToHsv(hex);
  if (v === 0) return [prev[0], prev[1], 0];
  if (s === 0) return [prev[0], 0, v];
  return [h, s, v];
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

// Keyboard / ARIA ranges. The same constants are used for keyboard limits and
// aria-valuemin/aria-valuemax so the two can never disagree.
const SATURATION_MIN = 0;
const SATURATION_MAX = 100;
const BRIGHTNESS_MIN = 0;
const BRIGHTNESS_MAX = 100;
const SPECTRUM_STEP = 1;
const HUE_MIN = 0;
const HUE_MAX = 360;
const HUE_STEP = 1;
const ALPHA_MIN = 0;
const ALPHA_MAX = 100;
const ALPHA_STEP = 1;
const LARGE_STEP_MULTIPLIER = 10;

/**
 * Compute the next slider value for a keydown event, or null if the key is not
 * handled by the slider (so the event is left alone for normal navigation).
 * Arrow keys move by `step`, Shift+Arrow and PageUp/PageDown move by 10 steps,
 * Home/End jump to the limits.
 */
function getSliderKeyValue(
  e: React.KeyboardEvent,
  current: number,
  min: number,
  max: number,
  step: number,
): number | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const amount = e.shiftKey ? step * LARGE_STEP_MULTIPLIER : step;
  let next: number;
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      next = current + amount;
      break;
    case 'ArrowLeft':
    case 'ArrowDown':
      next = current - amount;
      break;
    case 'PageUp':
      next = current + step * LARGE_STEP_MULTIPLIER;
      break;
    case 'PageDown':
      next = current - step * LARGE_STEP_MULTIPLIER;
      break;
    case 'Home':
      next = min;
      break;
    case 'End':
      next = max;
      break;
    default:
      return null;
  }
  return Math.max(min, Math.min(max, next));
}

/** Hides content visually while keeping it available to assistive technology and keyboard focus. */
const VISUALLY_HIDDEN_STYLE: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

const FOCUSABLE_SELECTOR = 'button, input, select, textarea, a[href], [tabindex]';

/** Focusable, enabled, visible elements inside `container`, in DOM order. */
function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.tabIndex < 0) return false;
    if ((el as HTMLButtonElement).disabled) return false;
    if (el.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
    for (let node: HTMLElement | null = el; node && node !== container.parentElement; node = node.parentElement) {
      const style = window.getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  });
}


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
  // Alpha only applies to alpha-capable formats; non-alpha formats always use 100%.
  const initialAlpha = formatSupportsAlpha(selectedFormat) ? parseAlpha(value) : 100;
  const instanceId = useId();
  const dialogTitleId = `wx-color-picker-title-${instanceId}`;
  
  // State
  // Spectrum state in HSV (unrounded so a chosen hex round-trips exactly).
  const [hsv, setHsv] = useState<[number, number, number]>(() => hexToHsv(initialHex));
  const [alpha, setAlpha] = useState(initialAlpha);
  const [format, setFormat] = useState<ColorFormat>(selectedFormat);
  const [colorInput, setColorInput] = useState(value);
  const [isOpen, setIsOpen] = useState(inline);
  
  // Refs
  const spectrumRef = useRef<HTMLDivElement>(null);
  const saturationSliderRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const alphaRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const restoreFocusOnCloseRef = useRef(true);
  const wasOpenRef = useRef(isOpen);
  
  const draggingSpectrum = useRef(false);
  const draggingHue = useRef(false);
  const draggingAlpha = useRef(false);
  const isUserTyping = useRef(false);
  const lastEmittedValueRef = useRef<string>('');

  const [h, s, v] = hsv;
  const currentHex = hsvToHex(h, s, v);
  const showAlpha = formatSupportsAlpha(format);
  
  // ── Emit color changes ──────────────────────────────────────────────────

  // The only place onChange is called for color changes (typing, swatches,
  // sliders, format changes). The input text is left alone while the user is
  // typing in it; it is normalized on blur.
  useEffect(() => {
    const formatted = formatColor(hsvToHex(h, s, v), format, alpha);
    if (!isUserTyping.current) setColorInput(formatted);

    // Only call onChange if the value actually changed
    if (formatted !== lastEmittedValueRef.current) {
      lastEmittedValueRef.current = formatted;
      onChange?.(formatted);
    }
  }, [h, s, v, alpha, format, onChange]);

  // ── Spectrum (saturation/brightness) interaction ────────────────────────

  const updateFromSpectrum = useCallback((clientX: number, clientY: number) => {
    const el = spectrumRef.current;
    if (!el || disabled) return;
    
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    
    // x = HSV saturation (left 0 -> right 100), y = HSV value (top 100 -> bottom 0),
    // matching the white->hue and transparent->black gradients.
    setHsv([h, Math.round(x * 100), Math.round((1 - y) * 100)]);
  }, [h, disabled]);

  const handleSpectrumMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled) return;
    // The spectrum container itself is not focusable; move focus to its saturation
    // slider so arrow keys keep working after a click.
    e.preventDefault();
    // Pointer focus: ask the browser not to show the keyboard focus guide.
    // (focusVisible is supported by Chromium/Firefox, ignored elsewhere; not yet in TS's DOM types.)
    const pointerFocus: FocusOptions & { focusVisible?: boolean } = { focusVisible: false };
    saturationSliderRef.current?.focus(pointerFocus);
    draggingSpectrum.current = true;
    updateFromSpectrum(e.clientX, e.clientY);
  }, [updateFromSpectrum, disabled]);

  // ── Hue slider interaction ──────────────────────────────────────────────

  const updateFromHue = useCallback((clientX: number) => {
    const el = hueRef.current;
    if (!el || disabled) return;
    
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setHsv([Math.round(x * 360), s, v]);
  }, [s, v, disabled]);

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

  // ── Keyboard accessibility ──────────────────────────────────────────────
  // Each slider follows the WAI-ARIA slider pattern: Right/Up increase, Left/Down
  // decrease, Home/End jump to the range limits. Unhandled keys (Tab, modified
  // keys, etc.) are not prevented, so normal page navigation keeps working.

  const handleSaturationKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (disabled) return;
    const next = getSliderKeyValue(e, Math.round(s), SATURATION_MIN, SATURATION_MAX, SPECTRUM_STEP);
    if (next === null) return;
    e.preventDefault();
    setHsv([h, next, v]);
  }, [h, s, v, disabled]);

  const handleBrightnessKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (disabled) return;
    const next = getSliderKeyValue(e, Math.round(v), BRIGHTNESS_MIN, BRIGHTNESS_MAX, SPECTRUM_STEP);
    if (next === null) return;
    e.preventDefault();
    setHsv([h, s, next]);
  }, [h, s, v, disabled]);

  const handleHueKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (disabled) return;
    const next = getSliderKeyValue(e, Math.round(h), HUE_MIN, HUE_MAX, HUE_STEP);
    if (next === null) return;
    e.preventDefault();
    setHsv([next, s, v]);
  }, [h, s, v, disabled]);

  const handleAlphaKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (disabled) return;
    const next = getSliderKeyValue(e, alpha, ALPHA_MIN, ALPHA_MAX, ALPHA_STEP);
    if (next === null) return;
    e.preventDefault();
    setAlpha(next);
  }, [alpha, disabled]);

  // ── Modal interactions ──────────────────────────────────────────────────

  /**
   * Close the modal. `restoreFocus` is false only when the user clicked
   * outside the picker, because focus then belongs to whatever they clicked.
   */
  const closeModal = useCallback((restoreFocus = true) => {
    restoreFocusOnCloseRef.current = restoreFocus;
    setIsOpen(false);
  }, []);

  const openModal = useCallback(() => {
    if (disabled) return;
    const active = document.activeElement as HTMLElement | null;
    returnFocusRef.current =
      active && wrapperRef.current?.contains(active) ? active : triggerRef.current;
    restoreFocusOnCloseRef.current = true;
    setIsOpen(true);
  }, [disabled]);

  const toggleModal = useCallback(() => {
    if (disabled) return;
    if (isOpen) closeModal();
    else openModal();
  }, [disabled, isOpen, openModal, closeModal]);

  // Close when clicking outside the picker.
  useEffect(() => {
    if (inline || !isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (draggingSpectrum.current || draggingHue.current || draggingAlpha.current) return;

      const target = e.target as Node;
      if (wrapperRef.current?.contains(target)) return;
      if (pickerRef.current?.contains(target)) return;

      closeModal(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [inline, isOpen, closeModal]);

  // ── Focus management for modal ──────────────────────────────────────────

  // Initial focus, focus trap (Tab / Shift+Tab) and Escape while the modal is open.
  // The listener is registered only while open and removed on close or unmount.
  useEffect(() => {
    if (inline || !isOpen || disabled) return;
    const modal = modalRef.current;
    if (!modal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusable = getFocusableElements(modal);
      if (focusable.length === 0) {
        e.preventDefault();
        modal.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const focusInside = !!active && modal.contains(active);

      if (e.shiftKey) {
        if (!focusInside || active === first || active === modal) {
          e.preventDefault();
          last.focus();
        }
      } else if (!focusInside || active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    // Move focus into the dialog: first focusable control, else the dialog itself.
    const initial = getFocusableElements(modal)[0] ?? modal;
    initial.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [inline, isOpen, disabled, closeModal]);

  // Restore focus only after a genuine open -> closed transition (never on mount).
  useEffect(() => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (inline || isOpen || !wasOpen) return;
    if (!restoreFocusOnCloseRef.current) return;
    const target = returnFocusRef.current ?? triggerRef.current;
    returnFocusRef.current = null;
    if (target && target.isConnected) target.focus();
  }, [isOpen, inline]);

  // ── Input handling ──────────────────────────────────────────────────────

  const handleColorInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const typed = e.target.value;
    isUserTyping.current = true;
    setColorInput(typed);
    
    const hex = parseColorToHex(typed);
    if (hex) {
      setHsv((prev) => hsvFromHex(hex, prev));
      // Non-alpha formats always keep alpha at 100%.
      setAlpha(formatSupportsAlpha(format) ? parseAlpha(typed) : 100);
      // onChange is emitted once by the sync effect, in the selected format.
      // isUserTyping stays true until blur so the text is not reformatted mid-edit.
    }
  }, [format]);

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
    
    setHsv((prev) => hsvFromHex(hex, prev));
    // Non-alpha formats always keep alpha at 100%.
    setAlpha(formatSupportsAlpha(format) ? parseAlpha(swatch) : 100);
    // The sync effect updates the input and emits onChange once, in the selected format.
    
    if (!inline) closeModal();
  }, [format, inline, disabled, closeModal]);

  // ── Format change ───────────────────────────────────────────────────────

  /**
   * Alpha rules when the format changes:
   * - alpha format -> non-alpha format (RGBA -> RGB, HSLA -> HSL): reset to 100%
   * - alpha format -> alpha format (RGBA -> HSLA): preserve alpha
   * - non-alpha format -> alpha format (RGB -> RGBA): start at 100%
   * Because non-alpha formats always hold alpha at 100%, the last rule follows
   * from the first; it is still enforced explicitly so no stale value leaks in.
   */
  const handleFormatChange = useCallback((newFormat: ColorFormat) => {
    const keepAlpha = formatSupportsAlpha(format) && formatSupportsAlpha(newFormat);
    setFormat(newFormat);
    if (!keepAlpha) setAlpha(100);
  }, [format]);

  // Keep the selected format valid if the consumer changes the `formats` prop.
  const supportedFormatsKey = supportedFormats.join(',');
  useEffect(() => {
    if (!supportedFormats.includes(format)) {
      handleFormatChange(getSafeFormat(defaultFormat, supportedFormats));
    }
    // supportedFormatsKey captures the array contents; the array identity may change every render.
  }, [supportedFormatsKey, defaultFormat, format, handleFormatChange]);

  // ── Render helpers ──────────────────────────────────────────────────────

  const spectrumCursorX = `${Math.max(3.5, Math.min(96.5, s))}%`;
  const spectrumCursorY = `${Math.max(3.5, Math.min(96.5, 100 - v))}%`;
  const hueCursorX = `${Math.max(3.5, Math.min(96.5, (h / 360) * 100))}%`;
  const alphaCursorX = `${Math.max(3.5, Math.min(96.5, alpha))}%`;
  const pureHueColor = hsvToHex(h, 100, 100);
  const satNow = Math.round(s);
  const brightnessNow = Math.round(v);
  const hueNow = Math.round(h);

  // ── Picker UI ───────────────────────────────────────────────────────────

  const pickerUI = (
    <div
      ref={pickerRef}
      className={`wx-color-picker ${className}`}
    >
      {/* Spectrum area: HSV plane with two independent sliders (saturation = x axis, brightness/value = y axis) */}
      <div
        ref={spectrumRef}
        className="wx-color-picker__spectrum"
        role="group"
        aria-label="Saturation and brightness"
        aria-disabled={disabled || undefined}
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
          ref={saturationSliderRef}
          className="wx-color-picker__spectrum-saturation"
          role="slider"
          aria-label="Saturation"
          aria-orientation="horizontal"
          aria-valuemin={SATURATION_MIN}
          aria-valuemax={SATURATION_MAX}
          aria-valuenow={satNow}
          aria-valuetext={`${satNow}%`}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? undefined : 0}
          onKeyDown={handleSaturationKeyDown}
          style={VISUALLY_HIDDEN_STYLE}
        />
        <div
          className="wx-color-picker__spectrum-brightness"
          role="slider"
          aria-label="Brightness"
          aria-orientation="vertical"
          aria-valuemin={BRIGHTNESS_MIN}
          aria-valuemax={BRIGHTNESS_MAX}
          aria-valuenow={brightnessNow}
          aria-valuetext={`${brightnessNow}%`}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? undefined : 0}
          onKeyDown={handleBrightnessKeyDown}
          style={VISUALLY_HIDDEN_STYLE}
        />
        {/* Focus guides: hidden by default; CSS shows the horizontal guide while
            Saturation has keyboard focus and the vertical guide for Brightness. */}
        <div
          className="wx-color-picker__spectrum-guide wx-color-picker__spectrum-guide--saturation"
          aria-hidden="true"
          hidden
          style={{ top: spectrumCursorY }}
        />
        <div
          className="wx-color-picker__spectrum-guide wx-color-picker__spectrum-guide--brightness"
          aria-hidden="true"
          hidden
          style={{ left: spectrumCursorX }}
        />
        <div
          className="wx-color-picker__spectrum-cursor"
          aria-hidden="true"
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
        role="slider"
        aria-label="Hue"
        aria-orientation="horizontal"
        aria-valuemin={HUE_MIN}
        aria-valuemax={HUE_MAX}
        aria-valuenow={hueNow}
        aria-valuetext={`${hueNow} degrees`}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? undefined : 0}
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
        onKeyDown={handleHueKeyDown}
      >
        <div
          aria-hidden="true"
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
          role="slider"
          aria-label="Opacity"
          aria-orientation="horizontal"
          aria-valuemin={ALPHA_MIN}
          aria-valuemax={ALPHA_MAX}
          aria-valuenow={alpha}
          aria-valuetext={`${alpha}%`}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? undefined : 0}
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
          onKeyDown={handleAlphaKeyDown}
        >
          <div
            aria-hidden="true"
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
          aria-label="Color value"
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
            aria-label="Color format"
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
        <button
          ref={triggerRef}
          className="wx-color-picker__trigger-preview"
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '4px',
            background: currentHex,
            opacity: alpha / 100,
            border: '1px solid #ccc',
            cursor: disabled ? 'default' : 'pointer',
            padding: 0,
          }}
          onClick={toggleModal}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="dialog"
          aria-expanded={isOpen && !disabled}
          type="button"
        />
        <input
          className="wx-color-picker__trigger-input"
          type="text"
          readOnly
          disabled={disabled}
          value={formatColor(currentHex, format, alpha)}
          onClick={toggleModal}
          aria-label="Selected color"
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
            aria-hidden="true"
            onClick={() => closeModal()}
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
            ref={modalRef}
            className="wx-color-picker__modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
            tabIndex={-1}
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
            <h2 id={dialogTitleId} style={VISUALLY_HIDDEN_STYLE}>Color picker</h2>
            {pickerUI}
          </div>
        </>
      )}
    </div>
  );
}
