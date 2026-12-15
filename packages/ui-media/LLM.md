# @waysnx/ui-media — AI Agent Guide

> **Part of the WaysNX UI Kit.** Full integration guide: see `@waysnx/ui-kit` LLM.md (shipped with that package).

---

## ⭐ What this package does

Media capture and display components — QR/barcode generation and scanning, signature capture, image/video/audio players, image cropping, OCR, and color picking with format control.

---

## Package info

- **npm:** `@waysnx/ui-media` v1.0.1 (companion package — NOT in `@waysnx/ui-kit` meta)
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
- Click to open modal; closes on selection, Escape, or click-outside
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

Switching between formats automatically shows/hides the alpha slider. Alpha values are preserved during format changes.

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
// Original behavior: HEX format, modal mode, no dropdowns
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

**Alpha behavior:** Automatic based on selected format. No manual toggle needed.

**Format selector:** Interactive dropdown when 2+ formats supplied. Disabled/hidden otherwise.

**Accessibility:** Full keyboard support, ARIA labels, click-outside detection (modal).

This component is indexed for AI agents, RAG pipelines, and documentation search.

### Usage Examples

#### Backward Compatible (All Defaults)
```tsx
<ColorPicker value="#3b82f6" onChange={(color) => setColor(color)} />
```

#### Multiple Color Formats with Format Switching
```tsx
const [format, setFormat] = useState<'hex' | 'rgb' | 'rgba'>('hex');
const [color, setColor] = useState('#3b82f6');

<ColorPicker 
  value={color}
  format={format}
  onChange={setColor}
/>
```

#### With Alpha Support
```tsx
<ColorPicker 
  value="rgba(59, 130, 246, 1)"
  format="rgba"
  showAlpha={true}
  onChange={setColor}
/>
```

#### With Custom Preset Colors
```tsx
<ColorPicker 
  value="#3b82f6"
  showSwatches={true}
  swatches={['#000000', '#ffffff', '#ef4444', '#3b82f6', '#22c55e']}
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
  showRecentColors={true}
  maxRecentColors={5}
  onAddRecentColor={(newColor) => {
    // App manages the list
    setRecent([newColor, ...recent.filter(c => c !== newColor).slice(0, 4)]);
  }}
  onChange={setColor}
/>
```

**Important:** Recent colors are **consumer-managed**. The component does not store colors locally. Your app:
1. Provides `recentColors` array via prop
2. Receives `onAddRecentColor(color)` callback
3. Updates state/storage to maintain the list

#### Full-Featured Example
```tsx
<ColorPicker 
  value="hsla(217, 97%, 60%, 1)"
  format="hsla"
  inline={true}
  showAlpha={true}
  showSwatches={true}
  swatches={['#ef4444', '#f97316', '#3b82f6', '#22c55e']}
  recentColors={recentColors}
  showRecentColors={true}
  showEyedropper={true}
  showCopyButton={true}
  showClearButton={true}
  onAddRecentColor={handleAddRecent}
  onClear={() => setColor('#3b82f6')}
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
- Internal: HSL (hue 0–360°, saturation 0–100%, lightness 0–100%)
- Output: Format specified via `format` prop

**Spectrum Mapping:**
- X-axis: Saturation (0–100%)
- Y-axis: Lightness inverse (0–100%)
- Hue: Independent slider (0–360°)

**Focus Management (Inline Mode):**
- Color input retains focus during typing
- Partial values allowed (e.g., `#abc` while typing)
- Updates color only when valid format entered
- PickerUI extracted as stable component to prevent focus loss on re-render

**Modal Behavior:**
- Click outside closes (except when dragging spectrum/hue/alpha)
- Escape key closes
- Click trigger toggles open/close
- Auto-closes after swatch selection (inline mode stays open)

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
- Preset swatches shown by default


