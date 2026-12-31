/**
 * @file types/index.ts
 * Core type definitions for @waysnx/ui-media
 */

// ─── QR & Barcode ────────────────────────────────────────────────────────────

export type BarcodeFormat =
  | 'CODE128' | 'CODE39' | 'EAN13' | 'EAN8'
  | 'UPC' | 'ITF14' | 'MSI' | 'pharmacode';

export type QRErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export interface QRCodeOptions {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  errorCorrection?: QRErrorCorrection;
  includeMargin?: boolean;
}

export interface BarcodeOptions {
  value: string;
  format?: BarcodeFormat;
  width?: number;
  height?: number;
  displayValue?: boolean;
  lineColor?: string;
  background?: string;
}

export interface ScanResult {
  value: string;
  format: string;
  timestamp: Date;
}

/** Decode a video frame. Return only values actually detected in the frame. */
export interface ScannerDecoder {
  detect: (video: HTMLVideoElement, formats?: readonly BarcodeFormat[]) => Promise<Array<{ value: string; format: string }>>;
}

// ─── Signature ───────────────────────────────────────────────────────────────

export interface SignatureData {
  dataUrl: string;
  isEmpty: boolean;
  timestamp?: Date;
}

export interface SignatureOptions {
  penColor?: string;
  penWidth?: number;
  backgroundColor?: string;
  width?: number;
  height?: number;
}

// ─── Viewers ─────────────────────────────────────────────────────────────────

export interface ImageViewerOptions {
  images: ImageItem[];
  initialIndex?: number;
  showThumbnails?: boolean;
  showZoom?: boolean;
  showNavigation?: boolean;
}

export interface ImageItem {
  src: string;
  alt?: string;
  title?: string;
  thumbnail?: string;
}

export interface VideoPlayerOptions {
  src: string;
  poster?: string;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  controls?: boolean;
}

export interface AudioPlayerOptions {
  src: string;
  title?: string;
  artist?: string;
  cover?: string;
  autoPlay?: boolean;
}

// ─── Additional Components ───────────────────────────────────────────────────

export interface ColorPickerOptions {
  value: string;
  onChange?: (color: string) => void;
  showAlpha?: boolean;
  showSwatches?: boolean;
  swatches?: string[];
  format?: 'hex' | 'rgb' | 'hsl';
}

export interface CropperOptions {
  src: string;
  aspectRatio?: number;
  onCrop?: (data: CropResult) => void;
  outputFormat?: 'png' | 'jpeg' | 'webp';
  quality?: number;
}

export interface CropResult {
  dataUrl: string;
  width: number;
  height: number;
  x: number;
  y: number;
}

export interface OCRScannerOptions {
  onResult?: (text: string) => void;
  accept?: string;
  maxSize?: number;
  language?: string;
}

// ─── Component Props ─────────────────────────────────────────────────────────

export interface QRCodeProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  errorCorrection?: QRErrorCorrection;
  showDownload?: boolean;
  className?: string;
}

export interface BarcodeProps {
  value: string;
  format?: BarcodeFormat;
  width?: number;
  height?: number;
  displayValue?: boolean;
  showDownload?: boolean;
  className?: string;
}

export interface QRScannerProps {
  decoder?: ScannerDecoder;
  onScan?: (result: ScanResult) => void;
  onError?: (error: Error) => void;
  active?: boolean;
  className?: string;
}

export interface BarcodeScannerProps {
  decoder?: ScannerDecoder;
  onScan?: (result: ScanResult) => void;
  onError?: (error: Error) => void;
  active?: boolean;
  formats?: BarcodeFormat[];
  className?: string;
}

export interface SignaturePadProps {
  onSave?: (data: SignatureData) => void;
  onClear?: () => void;
  penColor?: string;
  penWidth?: number;
  backgroundColor?: string;
  width?: number | string;
  height?: number;
  className?: string;
}

export interface SignatureViewerProps {
  src: string;
  verified?: boolean;
  signerName?: string;
  signedAt?: Date | string;
  onDownload?: () => void;
  className?: string;
}

export interface ImageViewerProps {
  images: ImageItem[];
  initialIndex?: number;
  showThumbnails?: boolean;
  showZoom?: boolean;
  showNavigation?: boolean;
  height?: string | number;
  className?: string;
}

export interface VideoPlayerProps {
  src: string;
  poster?: string;
  title?: string;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  showControls?: boolean;
  height?: string | number;
  className?: string;
}

export interface AudioPlayerProps {
  src: string;
  title?: string;
  artist?: string;
  cover?: string;
  autoPlay?: boolean;
  className?: string;
}

export type ColorFormat = 'hex' | 'rgb' | 'rgba' | 'hsl' | 'hsla' | 'hsv' | 'hsva';

/**
 * ColorPicker component props
 *
 * @property value - Current color. Can be hex, rgb, rgba, hsl, hsla, hsv, hsva. Default: '#3b82f6'
 * @property onChange - Callback fired when color changes; receives formatted color string
 * @property formats - Array of supported color formats. If omitted, defaults to ['hex', 'rgb', 'rgba']. If provided, overrides default. Supply ['hex'] for HEX only. Default: ['hex', 'rgb', 'rgba']
 * @property defaultFormat - Initial format selection. Must be included in `formats` if specified. Default: first format in array ('hex')
 * @property presets - Array of preset color strings to display. If omitted or empty, section is hidden. Default: undefined
 * @property recentColors - Array of recent colors (consumer-managed). If omitted or empty, section is hidden. Default: undefined
 * @property inline - Display mode. true = always visible, false = modal (default). Default: false
 * @property className - Additional CSS classes for root element. Default: ''
 * @property disabled - Disable all interactions. Default: false
 * @property ariaLabel - ARIA label for trigger button (modal mode only). Default: 'Open color picker'
 */
export interface ColorPickerProps {
  // Core
  value?: string;
  onChange?: (color: string) => void;
  
  // Format control
  formats?: ColorFormat[];
  defaultFormat?: ColorFormat;
  
  // Presets and recent colors (consumer-controlled)
  presets?: string[];
  recentColors?: string[];
  
  // Display modes
  inline?: boolean;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

export interface CropperProps {
  src: string;
  aspectRatio?: number;
  onCrop?: (data: CropResult) => void;
  outputFormat?: 'png' | 'jpeg' | 'webp';
  quality?: number;
  className?: string;
}

export interface OCRScannerProps {
  /** Application OCR integration. The signal is aborted when a request is replaced or cancelled. */
  recognize?: (file: File, signal: AbortSignal) => Promise<string>;
  onResult?: (text: string) => void;
  onError?: (error: Error) => void;
  accept?: string;
  maxSize?: number;
  className?: string;
}
