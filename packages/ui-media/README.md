# @waysnx/ui-media

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide — image, video, and media components.

Media and visual components from WaysNX — QR/barcode, signatures, image/video/audio, OCR, and color picker.

## Installation

```bash
npm install @waysnx/ui-media
```

Requires `react` and `react-dom` (>=18) as peer dependencies.

If your bundler does not import package CSS automatically, include the stylesheet:

```ts
import "@waysnx/ui-media/dist/index.css";
```

## Overview

`@waysnx/ui-media` provides rich-media and visual components — QR and barcode generation and scanning, signature capture and display, image/video/audio viewing, OCR scanning, and color selection.

## Representative exports

- Codes: `QRCode`, `Barcode`, `QRScanner`, `BarcodeScanner`, `OCRScanner`
- Signatures & images: `SignaturePad`, `SignatureViewer`, `ImageViewer`, `Cropper`
- Media & color: `VideoPlayer`, `AudioPlayer`, `ColorPicker`
- Hook: `useSignature`

See the documentation site for the complete, authoritative export and prop reference.

## Usage

```tsx
import { QRCode, ColorPicker } from "@waysnx/ui-media";

export function Example() {
  return (
    <>
      <QRCode value="https://uikit.waysnx.tech" />
      
      {/* Modal color picker (default) */}
      <ColorPicker value="#3b82f6" onChange={setColor} />
      
      {/* Inline picker with multiple formats */}
      <ColorPicker 
        value="#ef4444"
        formats={['hex', 'rgb', 'rgba']}
        inline={true}
        onChange={setColor}
      />
      
      {/* With presets and recent colors */}
      <ColorPicker
        value={color}
        formats={['hex', 'rgb', 'rgba']}
        presets={['#FF0000', '#00FF00', '#0000FF']}
        recentColors={recentColors}
        onChange={setColor}
      />
    </>
  );
}
```

### ColorPicker Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | string | `#3b82f6` | Current color in any supported format (hex, rgb, rgba, hsl, hsla, hsv, hsva) |
| `onChange` | (color: string) => void | — | Callback fired when color changes; receives formatted color based on current format |
| `formats` | ColorFormat[] | `['hex', 'rgb', 'rgba']` | Supported color formats. Omit to use defaults; provide empty array or specific formats to override. 2+ formats show interactive dropdown. |
| `defaultFormat` | ColorFormat | First in `formats` array ('hex') | Initial format selection. Must be in `formats` if specified. Falls back safely if invalid. |
| `presets` | string[] | undefined | Array of preset color strings. Only shown if provided and non-empty. Consumer controls the palette. |
| `recentColors` | string[] | undefined | Array of recent colors. Only shown if provided and non-empty. Application manages storage and state. |
| `inline` | boolean | `false` | Display mode: `true` = always-visible inline picker, `false` = modal with trigger button |
| `className` | string | `''` | Additional CSS classes for root element |
| `disabled` | boolean | `false` | Disable all interactions |
| `ariaLabel` | string | `'Open color picker'` | Accessibility label for trigger button (modal mode only) |

#### Display Modes

**Modal Mode** (`inline={false}` — default):
- Picker is hidden by default and shown as a trigger button with colored preview and read-only color display
- Click the trigger button (or focus it and press Enter/Space) to open the modal
- Modal closes when user selects a preset/recent color, presses Escape, or clicks outside
- Suitable for compact UIs, forms, toolbars

**Inline Mode** (`inline={true}`):
- Picker is always visible in the page flow
- No modal overlay or trigger button
- Suitable for dedicated color selection forms, settings panels

#### Color Format Support

Supply supported formats via the `formats` array:

```tsx
// No formats provided — Default to 3 formats (HEX, RGB, RGBA) with dropdown
<ColorPicker value="#3b82f6" onChange={setColor} />

// HEX only — Override default with single format, no dropdown
<ColorPicker value="#3b82f6" formats={['hex']} onChange={setColor} />

// Multiple formats — Interactive dropdown with custom formats
<ColorPicker 
  value="#3b82f6"
  formats={['hex', 'rgb', 'rgba']}
  defaultFormat="hex"
  onChange={setColor}
/>

// All 7 formats
<ColorPicker 
  value="rgba(59, 130, 246, 1)"
  formats={['hex', 'rgb', 'rgba', 'hsl', 'hsla', 'hsv', 'hsva']}
  defaultFormat="rgba"
  onChange={setColor}
/>
```

**Dropdown Visibility Rules:**

| Configuration | Result |
|---|---|
| `formats` omitted | Dropdown shown with 3 default formats (HEX, RGB, RGBA) |
| `formats={['hex']}` | No dropdown; HEX only |
| `formats={['hex', 'rgb']}` | Dropdown shown; user can switch between 2 formats |
| `formats={['hex', 'rgb', 'rgba', ...]}` | Dropdown shown; user can switch to any supplied format |
| `formats={[]}` | Safe fallback to HEX only; no dropdown |

**Supported Formats:**
- `hex` - Hexadecimal (#RRGGBB)
- `rgb` - RGB (r, g, b)
- `rgba` - RGBA with opacity (r, g, b, a)
- `hsl` - HSL (h, s, l)
- `hsla` - HSLA with opacity (h, s, l, a)
- `hsv` - HSV (h, s, v)
- `hsva` - HSVA with opacity (h, s, v, a)

Selecting a different format updates the displayed color representation while preserving the actual color.

#### Automatic Alpha / Opacity Handling

Alpha is automatically available when the selected format supports it:

| Format | Opacity Slider |
|---|---|
| HEX | Hidden |
| RGB | Hidden |
| RGBA | Visible |
| HSL | Hidden |
| HSLA | Visible |
| HSV | Hidden |
| HSVA | Visible |

When the user switches to an alpha-supporting format, the opacity slider appears automatically.
When switching to a non-alpha format, the slider disappears.

**Alpha when the format changes:**

| Format change | Alpha |
|---|---|
| RGBA → RGB, HSLA → HSL, HSVA → HSV (alpha → non-alpha) | Reset to 100% |
| RGBA → HSLA, HSLA → HSVA, … (alpha → alpha) | Preserved |
| RGB → RGBA, HSL → HSLA, HEX → RGBA, … (non-alpha → alpha) | Starts at 100% |

Non-alpha formats always emit opaque values. If the initial `value` carries an alpha (e.g. `rgba(…, 0.5)`) but the initial format has no alpha channel, alpha starts at 100%.

```tsx
<ColorPicker
  value="rgba(59, 130, 246, 1)"
  formats={['rgb', 'rgba']}
  defaultFormat="rgba"
  onChange={setColor}
/>
// Opacity slider is visible for RGBA
// Switch to HSLA: alpha is kept
// Switch to RGB: slider hidden, value becomes opaque; switching back to RGBA starts at 100%
```

#### Preset Colors

Consumer provides the preset palette. The component displays the array and allows selection:

```tsx
<ColorPicker
  value={color}
  presets={['#FF0000', '#00FF00', '#0000FF', '#FFFF00']}
  onChange={setColor}
/>
```

**Behavior:**
- Only displayed if `presets` is provided and contains at least one color
- If omitted or empty, the preset section is hidden
- Clicking a preset updates the color
- Changes are notified through the `onChange` callback
- Application controls which colors to supply

#### Recent Colors

Consumer manages the recent-colors array in application state. Component displays it and allows selection:

```tsx
const [color, setColor] = useState('#3b82f6');
const [recent, setRecent] = useState<string[]>(['#ef4444', '#22c55e']);

const handleColorChange = (newColor: string) => {
  setColor(newColor);
  setRecent([newColor, ...recent.filter(c => c !== newColor).slice(0, 4)]);
};

<ColorPicker
  value={color}
  recentColors={recent}
  onChange={handleColorChange}
/>
```

**Behavior:**
- Only displayed if `recentColors` is provided and contains at least one color
- If omitted or empty, the recent-colors section is hidden
- Clicking a recent color updates the color
- Changes are notified through the `onChange` callback
- Application manages storage, state, and persistence
- Component does not store recent colors internally, in localStorage, or any other storage
- Application is responsible for maintaining the list (adding, removing, ordering)

#### Input Focus & Interaction

- Input retains focus while typing color values
- Color changes are reflected in real-time
- A typed valid color is emitted once via onChange in the selected format; the text you typed is kept until the input loses focus, then normalized to that format
- Both manual input and picker interaction work smoothly
- Modal and inline modes both support full interaction

#### Accessibility

**Keyboard (all sliders follow the WAI-ARIA slider pattern):**

| Control | Accessible name | Range | Keys |
|---|---|---|---|
| Spectrum, horizontal axis | `Saturation` | 0–100 (%) | Arrow keys ±1, Shift+Arrow or PageUp/PageDown ±10, Home = 0, End = 100 |
| Spectrum, vertical axis | `Brightness` (HSV value) | 0–100 (%) | Same keys as above |
| Hue strip | `Hue` | 0–360 (degrees) | Same keys; Home = 0, End = 360 |
| Opacity strip (alpha formats only) | `Opacity` | 0–100 (%) | Same keys; Home = 0, End = 100 |

The two-dimensional spectrum is an HSV saturation/brightness plane for the current hue (left → right: saturation 0 → 100%, top → bottom: brightness 100 → 0%). It is a `role="group"` named "Saturation and brightness" containing two independent sliders, so each value is announced and adjusted separately. Pointer and keyboard input cover the same range, so white (top-left), black (bottom edge) and the pure hue (top-right) are all reachable. When a slider has keyboard focus, a dashed guide through the selector shows which one: horizontal for Saturation, vertical for Brightness. Right/Up increase and Left/Down decrease the focused slider. Keys the sliders do not handle (Tab, modified keys, letters) are not intercepted. When `disabled`, the sliders are `aria-disabled="true"`, removed from the tab order and ignore input.

The color text input is labelled "Color value" and the format dropdown "Color format".

**Modal dialog (`inline={false}`):**
- The trigger is a native `<button>` (named by `ariaLabel`, `aria-haspopup="dialog"`, `aria-expanded`) and is disabled when `disabled` is set.
- The picker opens as `role="dialog"` with `aria-modal="true"`, named "Color picker".
- Focus moves to the first control (the Saturation slider) when it opens, and Tab / Shift+Tab wrap inside the dialog. Hidden and disabled controls are skipped.
- Escape, a backdrop click or choosing a preset/recent color closes the dialog and returns focus to the trigger. A click elsewhere on the page closes it without moving focus away from what was clicked.
- Focus is never moved on initial mount; it is only restored after the dialog actually closes.
- Document listeners are registered only while the dialog is open and are removed on close and on unmount.

Inline mode has no trigger, dialog or focus trap.

## Documentation

Full component and API reference: https://uikit.waysnx.tech

## OCR scanning

Supply `recognize(file, signal)` to `OCRScanner` to integrate your OCR service. It must return a promise of text. `onResult` receives the text and `onError` reports failures. The component checks the `accept` rules and `maxSize` in MiB before calling the provider. Cancellation, replacement and unmount abort the signal and ignore late results. Validate files again on the server and apply your application's data handling policies.

## Camera scanning

`QRScanner` and `BarcodeScanner` use the browser's `BarcodeDetector` when available. Camera access requires a secure context and permission. For browsers without the API, provide a `decoder` implementing `ScannerDecoder.detect(video, formats?)`, which returns an array of `{ value, format }` results. Return an empty array when no code is detected. The components call `onScan` with the decoded value, format and timestamp, and call `onError` on camera or decoder failure. Use `active={false}` to pause and release the camera. The Stop button and unmount also release it. Consecutive identical results are suppressed until the code changes or leaves the frame.

Native format support varies by browser. Supply a decoder for formats the browser does not support. Applications must validate scanned values before using them.

## Barcode output

`Barcode` renders CODE128 for printable ASCII, EAN13, EAN8 and UPC-A (`UPC`). Retail values must include a valid check digit. Pass values as strings to preserve leading zeros. The SVG includes clear margins and uses whole modules. Increase the width if the value does not fit.

Invalid values and unavailable formats (CODE39, ITF14, MSI and pharmacode) show a status message with no SVG or download. These formats remain in the shared type for compatibility. Verify labels with your target scanner before printing.

SignaturePad supports pointer input, preserves strokes when resized, and exports the configured background with the PNG.
