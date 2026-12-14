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
      
      {/* Inline color picker */}
      <ColorPicker value="#3b82f6" inline={true} />
      
      {/* Modal color picker (default) */}
      <ColorPicker value="#ef4444" inline={false} />
    </>
  );
}
```

### ColorPicker Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | string | `#3b82f6` | Current color in hex format (`#RRGGBB`) |
| `onChange` | function | — | Callback fired when color changes; receives hex color string |
| `showSwatches` | boolean | `true` | Show preset color swatches below picker |
| `swatches` | string[] | Tailwind palette (10 colors) | Array of hex color swatches: `['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b']` |
| `inline` | boolean | `false` | Display mode: `true` for always-visible inline picker, `false` for modal picker with trigger button |
| `className` | string | — | Additional CSS class names applied to root element |
| `showAlpha` | boolean | `false` | ⚠️ **Not yet implemented** — Reserved for future alpha channel support |
| `format` | 'hex' \| 'rgb' \| 'hsl' | `'hex'` | ⚠️ **Not yet implemented** — Currently only hex format is supported |

#### Display Modes

**Inline Mode** (`inline: true`):
- Picker is always visible in the page flow
- No modal overlay or trigger button
- Color updates in real-time as user interacts with spectrum and hue sliders
- Suitable for forms, settings panels, and inline color selection

**Modal Mode** (`inline: false` — default):
- Picker is hidden by default
- Clicking the trigger button (preview square + read-only hex display) opens the modal
- Modal closes when:
  - User selects a color (or swatch)
  - User presses the Escape key
  - User clicks outside the picker
- Compact, collapsed by default; expands only when needed

#### Input & Interaction

- **Hex Input:** Accepts 7-character hex codes (`#RRGGBB`). Input retains focus during typing in inline mode.
- **Spectrum Selector:** White circle shows current saturation and lightness; click and drag to adjust
- **Hue Slider:** Red-to-red gradient; click and drag to adjust hue
- **Color Swatches:** Click any swatch to select that color instantly

#### Styling & Customization

The ColorPicker uses standard UI-Core CSS tokens for full customization. All styling is applied via CSS variables with fallback values:

```css
/* Override in your app's CSS: */
:root {
  --wx-color-surface: #ffffff;        /* Picker background */
  --wx-color-border: #e2e8f0;         /* Borders */
  --wx-color-text: #1e293b;           /* Text color */
  --wx-color-primary: #f19924;        /* Focus state color */
  --wx-shadow-focus: 0 0 0 3px rgba(241, 153, 36, 0.1); /* Focus shadow */
  --wx-font-size-sm: 14px;            /* Hex input font size */
  --wx-input-height: 40px;            /* Input height */
  --wx-radius-md: 8px;                /* Border radius */
}
```

**Font:** Uses `font-family: inherit`, so the picker adopts your document or parent container's font family.

## Documentation

Full component and API reference: https://uikit.waysnx.tech
