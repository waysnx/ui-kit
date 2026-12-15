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
- Click the trigger button to open the modal
- Modal closes when user selects color, presses Escape, or clicks outside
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
Alpha values are always preserved during format changes.

```tsx
<ColorPicker
  value="rgba(59, 130, 246, 1)"
  formats={['rgb', 'rgba']}
  defaultFormat="rgba"
  onChange={setColor}
/>
// Opacity slider is visible for RGBA
// Switch to RGB to hide the slider (alpha preserved internally)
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
- Both manual input and picker interaction work smoothly
- Modal and inline modes both support full interaction

#### Accessibility

- Full keyboard support in spectrum and hue sliders
- ARIA labels on all interactive elements
- Escape key closes modal
- Click-outside detection closes modal
- Focus management preserved during interaction

## Documentation

Full component and API reference: https://uikit.waysnx.tech
