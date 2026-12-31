# @waysnx/ui-media — AI Agent Guide

> **Part of the WaysNX UI Kit.** Full integration guide: see `@waysnx/ui-kit` LLM.md (shipped with that package).

---

## ⭐ What this package does

Media capture and display components — QR/barcode generation and scanning, signature capture, image/video/audio players, image cropping, OCR, and color picking with format control.

---

## Package info

- **npm:** `@waysnx/ui-media` v1.1.0 (companion package — NOT in `@waysnx/ui-kit` meta)
- **Install:** `npm install @waysnx/ui-media`
- **Peer deps:** `react >=18`, `react-dom >=18`
- **CSS (required):** `import '@waysnx/ui-media/dist/index.css'`

---

## Exported components

| Component | Purpose |
|-----------|---------|
| `QRCode` | QR code generator |
| `Barcode` | Barcode generator |
| `QRScanner` | Camera-based QR code scanner |
| `BarcodeScanner` | Camera-based barcode scanner |
| `SignaturePad` | Signature capture pad |
| `SignatureViewer` | Display captured signatures |
| `ImageViewer` | Image display with zoom/pan |
| `Cropper` | Image cropping tool |
| `VideoPlayer` | Video player with controls |
| `AudioPlayer` | Audio player with controls |
| `OCRScanner` | Optical character recognition |
| `ColorPicker` | Color selection tool with format support, automatic alpha handling, presets, and recent colors |

## Hooks

- `useSignature` — signature capture state management

---

## ColorPicker: Simplified Color Selection

The `ColorPicker` component provides color selection with support for multiple formats, automatic transparency control, preset colors, and consumer-managed recent colors.

### Quick Start

**HEX only (original behavior, backward compatible):**
```tsx
<ColorPicker value="#3b82f6" onChange={setColor} />
```

**Multiple formats with dropdown:**
```tsx
<ColorPicker
  value="#3b82f6"
  formats={['hex', 'rgb', 'rgba', 'hsl', 'hsla', 'hsv', 'hsva']}
  defaultFormat="hex"
  onChange={setColor}
/>
```

**With presets and recent colors:**
```tsx
<ColorPicker
  value={color}
  formats={['hex', 'rgb', 'rgba']}
  presets={['#FF0000', '#00FF00', '#0000FF']}
  recentColors={recent}
  onChange={setColor}
/>
```

### Display Modes

**Modal Mode** (`inline={false}` — default):
- Picker hidden by default; shown as trigger button with colored preview and read-only hex display
- Click (or Enter/Space on the trigger button) to open the modal; closes on preset/recent selection, Escape, backdrop click, or click-outside
- Compact, suitable for forms and toolbars

**Inline Mode** (`inline={true}`):
- Picker always visible in page flow
- Real-time interaction
- Suitable for dedicated color selection forms

### Supported Color Formats

| Format | Example | Output |
|--------|---------|--------|
| `hex` | `#3b82f6` | HEX color string |
| `rgb` | `rgb(59, 130, 246)` | RGB notation |
| `rgba` | `rgba(59, 130, 246, 1)` | RGBA with alpha |
| `hsl` | `hsl(217, 97%, 60%)` | HSL notation |
| `hsla` | `hsla(217, 97%, 60%, 1)` | HSLA with alpha |
| `hsv` | `hsv(217, 76%, 96%)` | HSV notation |
| `hsva` | `hsva(217, 76%, 96%, 1)` | HSVA with alpha |

**Note:** The `formats` prop supplies the available formats. If omitted, defaults to `['hex', 'rgb', 'rgba']` and shows the interactive dropdown. The component automatically converts between them. The selected format affects the `onChange` output format only; the actual color remains unchanged when switching formats.

### Automatic Alpha Handling

Alpha slider appears only when the selected format supports it:

| Format | Alpha Slider |
|---|---|
| HEX, RGB | Hidden |
| RGBA | Visible |
| HSL | Hidden |
| HSLA | Visible |
| HSV | Hidden |
| HSVA | Visible |

Switching between formats automatically shows/hides the alpha slider.

**Alpha when the format changes:**

| Format change | Alpha |
|---|---|
| RGBA → RGB, HSLA → HSL, HSVA → HSV (alpha → non-alpha) | Reset to 100% |
| RGBA → HSLA, HSLA → HSVA, … (alpha → alpha) | Preserved |
| RGB → RGBA, HSL → HSLA, HEX → RGBA, … (non-alpha → alpha) | Starts at 100% |

Non-alpha formats always emit opaque values. If the initial `value` carries an alpha (e.g. `rgba(…, 0.5)`) but the initial format has no alpha channel, alpha starts at 100%.

### Format Dropdown Visibility

| Configuration | Behavior |
|---|---|
| `formats` omitted | Interactive dropdown shown; default formats: ['hex', 'rgb', 'rgba'] |
| `formats={['hex']}` | No dropdown; HEX only |
| `formats={['hex', 'rgb']}` | Interactive dropdown shown |
| `formats={['hex', 'rgb', 'rgba', ...]}` | Interactive dropdown shown |
| `defaultFormat` invalid | Falls back to first in array or 'hex' |

### Presets & Recent Colors

**Presets** — Consumer-supplied static palette:
```tsx
<ColorPicker presets={['#FF0000', '#00FF00', '#0000FF']} />
```
- Only shown if provided and non-empty
- Consumer controls which colors to offer
- Clicking a preset updates the color via `onChange`

**Recent Colors** — Consumer-managed history:
```tsx
const [recent, setRecent] = useState<string[]>([]);

const handleColorChange = (newColor: string) => {
  setColor(newColor);
  setRecent([newColor, ...recent.filter(c => c !== newColor).slice(0, 4)]);
};

<ColorPicker recentColors={recent} onChange={handleColorChange} />
```
- Only shown if provided and non-empty
- Application manages the array in state
- Component does not store colors internally
- Clicking a recent color updates the color via `onChange`

### Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | string | `'#3b82f6'` | Current color (any supported format) |
| `onChange` | (color: string) => void | — | Callback when color changes |
| `formats` | ColorFormat[] | undefined | Supported formats array; 2+ shows dropdown |
| `defaultFormat` | ColorFormat | First in array or 'hex' | Initial format |
| `presets` | string[] | undefined | Preset colors array |
| `recentColors` | string[] | undefined | Recent colors array (consumer-managed) |
| `inline` | boolean | `false` | Display mode: true = inline, false = modal |
| `className` | string | `''` | Additional CSS classes |
| `disabled` | boolean | `false` | Disable interactions |
| `ariaLabel` | string | `'Open color picker'` | Accessibility label (modal only) |

### Backward Compatibility

✅ **100% Backward Compatible**

Existing code continues to work unchanged:
```tsx
// Modal mode, starts in HEX; default dropdown offers HEX, RGB, RGBA
<ColorPicker value="#3b82f6" onChange={setColor} />
```

All new features (formats, presets, recent colors) are opt-in through new props.

### Examples

**Basic usage (original):**
```tsx
<ColorPicker value={color} onChange={setColor} />
```

**Multiple formats:**
```tsx
<ColorPicker
  value={color}
  formats={['hex', 'rgb', 'rgba']}
  onChange={setColor}
/>
```

**RGBA with alpha:**
```tsx
<ColorPicker
  value="rgba(59, 130, 246, 0.5)"
  formats={['rgb', 'rgba']}
  defaultFormat="rgba"
  onChange={setColor}
/>
```

**Inline with all features:**
```tsx
<ColorPicker
  value={color}
  formats={['hex', 'rgb', 'rgba', 'hsl', 'hsla', 'hsv', 'hsva']}
  defaultFormat="hex"
  presets={['#FF0000', '#00FF00', '#0000FF']}
  recentColors={recent}
  inline={true}
  onChange={setColor}
/>
```

---

## AI & Integration Notes

**Keywords:** colorpicker, color, picker, inline, modal, spectrum, hex, rgb, hsl, hsv, alpha, transparency, formats, presets, recent-colors

**Integration pattern:** Consumer provides arrays (formats, presets, recentColors). Component displays them and notifies consumer via `onChange`. No internal persistence.

**Alpha behavior:** Automatic based on selected format. No manual toggle needed. Alpha → non-alpha resets to 100%, alpha → alpha preserves, non-alpha → alpha starts at 100%.

**Format selector:** Interactive dropdown when 2+ formats supplied. Disabled/hidden otherwise.

**Accessibility:** Saturation, Brightness, Hue and Opacity are separate keyboard-operable `role="slider"` controls (arrows, Shift/PageUp/PageDown, Home/End) with aria-valuemin/max/now/text. Modal mode is an `aria-modal` dialog named "Color picker" with initial focus, a Tab trap, Escape to close and focus return to the trigger button.

### Accessibility

**Keyboard (all sliders follow the WAI-ARIA slider pattern):**

| Control | Accessible name | Range | Keys |
|---|---|---|---|
| Spectrum, horizontal axis | `Saturation` | 0–100 (%) | Arrow keys ±1, Shift+Arrow or PageUp/PageDown ±10, Home = 0, End = 100 |
| Spectrum, vertical axis | `Brightness` (HSV value) | 0–100 (%) | Same keys as above |
| Hue strip | `Hue` | 0–360 (degrees) | Same keys; Home = 0, End = 360 |
| Opacity strip (alpha formats only) | `Opacity` | 0–100 (%) | Same keys; Home = 0, End = 100 |

The two-dimensional spectrum is an HSV saturation/brightness plane for the current hue (left → right: saturation 0 → 100%, top → bottom: brightness 100 → 0%). It is a `role="group"` named "Saturation and brightness" containing two independent sliders, so each value is announced and adjusted separately. Pointer and keyboard input cover the same range, so white (top-left), black (bottom edge) and the pure hue (top-right) are all reachable. When a slider has keyboard focus, a dashed guide through the selector shows which one: horizontal for Saturation, vertical for Brightness. Right/Up increase and Left/Down decrease the focused slider. Keys the sliders do not handle (Tab, modified keys, letters) are not intercepted. When `disabled`, the sliders are `aria-disabled="true"`, removed from the tab order and ignore input.

**Modal dialog (`inline={false}`):**
- The trigger is a native `<button>` (named by `ariaLabel`, `aria-haspopup="dialog"`, `aria-expanded`) and is disabled when `disabled` is set.
- The picker opens as `role="dialog"` with `aria-modal="true"`, named "Color picker".
- Focus moves to the first control (the Saturation slider) when it opens, and Tab / Shift+Tab wrap inside the dialog. Hidden and disabled controls are skipped.
- Escape, a backdrop click or choosing a preset/recent color closes the dialog and returns focus to the trigger. A click elsewhere on the page closes it without moving focus away from what was clicked.
- Focus is never moved on initial mount; it is only restored after the dialog actually closes.
- Document listeners are registered only while the dialog is open and are removed on close and on unmount.

Inline mode has no trigger, dialog or focus trap.

This component is indexed for AI agents, RAG pipelines, and documentation search.

### Usage Examples

#### Backward Compatible (All Defaults)
```tsx
<ColorPicker value="#3b82f6" onChange={(color) => setColor(color)} />
```

#### Multiple Color Formats with Format Switching
```tsx
const [color, setColor] = useState('#3b82f6');

// The user picks the format in the built-in dropdown; onChange receives the
// color in the selected format.
<ColorPicker
  value={color}
  formats={['hex', 'rgb', 'hsl']}
  defaultFormat="hex"
  onChange={setColor}
/>
```

#### With Alpha Support
```tsx
// The opacity slider is shown automatically for rgba / hsla / hsva.
<ColorPicker
  value="rgba(59, 130, 246, 0.5)"
  formats={['rgb', 'rgba', 'hsla']}
  defaultFormat="rgba"
  onChange={setColor}
/>
```

#### With Custom Preset Colors
```tsx
<ColorPicker
  value="#3b82f6"
  presets={['#000000', '#ffffff', '#ef4444', '#3b82f6', '#22c55e']}
  onChange={setColor}
/>
```

#### With Recent Colors (Consumer-Managed)
```tsx
const [color, setColor] = useState('#3b82f6');
const [recent, setRecent] = useState<string[]>([]);

<ColorPicker
  value={color}
  recentColors={recent}
  onChange={(newColor) => {
    setColor(newColor);
    // App manages the list
    setRecent((prev) => [newColor, ...prev.filter((c) => c !== newColor).slice(0, 4)]);
  }}
/>
```

**Important:** Recent colors are **consumer-managed**. The component does not store colors locally. Your app:
1. Provides the `recentColors` array via prop
2. Receives new colors through `onChange`
3. Updates state/storage to maintain the list

#### Full-Featured Example
```tsx
<ColorPicker
  value="hsla(217, 91%, 60%, 1)"
  formats={['hex', 'rgb', 'rgba', 'hsl', 'hsla', 'hsv', 'hsva']}
  defaultFormat="hsla"
  inline={true}
  presets={['#ef4444', '#f97316', '#3b82f6', '#22c55e']}
  recentColors={recentColors}
  onChange={setColor}
/>
```

### CSS Token Customization

The ColorPicker uses standard UI-Core CSS tokens for full customization. Override in your app:

```css
:root {
  /* Surfaces & borders */
  --wx-color-surface: #ffffff;
  --wx-color-border: #e2e8f0;
  --wx-color-text: #1e293b;
  
  /* Interaction */
  --wx-color-primary: #f19924;
  --wx-shadow-focus: 0 0 0 3px rgba(241, 153, 36, 0.1);
  
  /* Sizing & spacing */
  --wx-font-size-sm: 14px;
  --wx-input-height: 40px;
  --wx-radius-md: 8px;
}
```

**Font:** ColorPicker uses `font-family: inherit`, adopting fonts from parent container or document.

### Implementation Details

**Selector Circle Positioning:**
- Size: 14px diameter (7px radius)
- Bounds: Clamped to [3.5%, 96.5%] on both axes to stay fully visible within container
- Rendering: White border with shadow; centered on color point

**Color Conversion:**
- Input: Any supported format (hex, rgb, rgba, hsl, hsla, hsv, hsva)
- Internal: HSV for the spectrum (hue 0–360°, saturation 0–100%, brightness/value 0–100%); HSV is not an extra output format, `onChange` always uses the selected format
- Output: The format currently selected in the dropdown (initially `defaultFormat`)

**Spectrum Mapping:**
- X-axis: Saturation (0–100%)
- Y-axis: Brightness / HSV value (top 100% → bottom 0%), the same range for pointer and keyboard
- White, black and greys keep the previously selected hue (and saturation for black)
- Hue: Independent slider (0–360°)

**Focus Management (Inline Mode):**
- Color input retains focus during typing
- Partial values allowed (e.g., `#abc` while typing)
- Updates color only when valid format entered
- A typed valid color is emitted once via onChange in the selected format (e.g. typing rgba(…, 0.4) while RGB is selected emits rgb(…)); the text is not rewritten while typing and is normalized to the selected format on blur
- PickerUI extracted as stable component to prevent focus loss on re-render

**Modal Behavior:**
- Click outside closes (except when dragging spectrum/hue/alpha) without moving focus
- Escape key or backdrop click closes and returns focus to the trigger
- Click trigger toggles open/close
- Auto-closes after swatch selection and returns focus to the trigger (inline mode stays open)
- Focus is trapped inside the dialog while open; see **Accessibility** above

### Backward Compatibility

✅ **All new features are disabled by default.** Existing code requires no changes:

```tsx
// This works exactly as before
<ColorPicker value="#3b82f6" onChange={handleChange} />
```

Default values ensure:
- No breaking changes to existing consumers
- All advanced features opt-in only
- Modal mode (default) unchanged
- Hex format output (default) unchanged
- Presets and recent colors are shown only when supplied

## OCR scanning

Provide `recognize(file, signal): Promise<string>` to `OCRScanner`. Handle `onResult` and `onError`. The component checks `accept` and `maxSize` in MiB and aborts pending requests on cancellation, replacement or unmount. Validate uploaded files on the server.

## Camera scanning

`QRScanner` and `BarcodeScanner` use native `BarcodeDetector` or an application-provided `ScannerDecoder`. Supply `decoder.detect(video, formats?)` for unsupported browsers. Handle `onError` and validate `onScan` values in the application. Setting `active` to false releases camera resources.

## Barcode output

`Barcode` renders CODE128 for printable ASCII, EAN13, EAN8 and UPC-A (`UPC`). Retail values must include a valid check digit. Pass values as strings to preserve leading zeros. The SVG includes clear margins and uses whole modules. Increase the width if the value does not fit.

Invalid values and unavailable formats (CODE39, ITF14, MSI and pharmacode) show a status message with no SVG or download. These formats remain in the shared type for compatibility. Verify labels with your target scanner before printing.

SignaturePad uses pointer events and exports a PNG with the configured background. Resize preserves existing strokes.
