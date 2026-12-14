# @waysnx/ui-media — AI Agent Guide

> **Part of the WaysNX UI Kit.** Full integration guide: see `@waysnx/ui-kit` LLM.md (shipped with that package).

---

## ⭐ What this package does

Media capture and display components — QR/barcode generation and scanning, signature capture, image/video/audio players, image cropping, OCR, and color picking.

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
| `ColorPicker` | Color selection tool (inline or modal modes) |

## Hooks

- `useSignature` — signature capture state management

---

## ColorPicker: Inline vs Modal Modes

The `ColorPicker` component supports two display modes controlled by the `inline` prop:

### Modal Mode (default: `inline={false}`)
- **Display:** Picker is hidden by default; shown as a compact trigger with:
  - A colored preview square (clickable)
  - A read-only hex input field displaying current color
- **Interaction:** Click trigger to open modal; closes when:
  - User selects a color or swatch
  - User presses Escape
  - User clicks outside the picker
- **Use case:** Compact, collapsed interface; ideal for forms, toolbars, settings

### Inline Mode (`inline={true}`)
- **Display:** Picker is always visible in page flow
- **Interaction:** Real-time color updates; no modal overlay
- **Use case:** Color selection forms, settings panels, dedicated color picking UI

**Usage examples:**

```tsx
// Modal (default) - compact, hidden until needed
<ColorPicker value="#3b82f6" inline={false} onChange={handleColorChange} />

// Inline - always visible
<ColorPicker value="#3b82f6" inline={true} onChange={handleColorChange} />
```

---

## ColorPicker: Components & Interaction

### Visual Structure

**Spectrum Area (150px height)**
- Gradient shows saturation (left = white/desaturated, right = full color) and lightness (top = light, bottom = dark)
- Selector circle (white with shadow) indicates current selection
- Selector is clamped to container bounds; never extends outside

**Hue Slider (12px height)**
- Red-to-red gradient shows full hue range
- Selector circle indicates current hue

**Input Row**
- Colored preview square (36×36px) shows current color
- Hex input field (read-only in modal mode; editable in inline mode)
- Accepts 7-character hex codes (`#RRGGBB`)
- Retains focus during typing in inline mode

**Swatches (optional)**
- 10 default colors or custom array
- Click to instantly select color
- Active swatch shows highlighted border

### Keyboard & Mouse

- **Spectrum & Hue:** Click and drag to adjust
- **Swatches:** Click to select
- **Hex Input (inline mode):** Type to edit; partial values allowed while typing
- **Escape key (modal mode):** Close picker
- **Click outside (modal mode):** Close picker

---

## ColorPicker: Props & Customization

### Props

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| `value` | string | `#3b82f6` | Hex color (`#RRGGBB`) |
| `onChange` | (color: string) => void | — | Called when color changes |
| `showSwatches` | boolean | `true` | Show/hide swatches |
| `swatches` | string[] | Tailwind 10-color palette | Custom swatch colors |
| `inline` | boolean | `false` | Display mode |
| `className` | string | — | Root element classes |
| `showAlpha` | boolean | `false` | ⚠️ **Future:** Alpha channel |
| `format` | 'hex' \| 'rgb' \| 'hsl' | `'hex'` | ⚠️ **Future:** Only hex works now |

### CSS Token Customization

The ColorPicker uses standard UI-Core tokens. Override in your app:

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

### Font Inheritance

The ColorPicker uses `font-family: inherit`, so it adopts fonts from its parent container or document. No custom font family is hardcoded.

---

## ColorPicker: Implementation Notes

### Modal Trigger
- **Preview square:** 36×36px, clickable, toggles modal open/close
- **Hex input:** Read-only in modal mode; shows current color as text
- **Trigger layout:** Flex row; preview square left, hex input right

### Inline Hex Input
- **Fully editable:** Users can type hex values directly
- **Focus retention:** Remains focused during typing; prevents DOM recreation
- **Partial values:** Allows typing incomplete values (e.g., `#abc`); updates on completion
- **Validation:** Updates color only when valid hex (`#RRGGBB`) is entered
- **Max length:** 7 characters enforced

### Selector Circle Positioning
- **Size:** 14px diameter (7px radius)
- **Rendering:** White border with shadow; centered on color point
- **Bounds:** Clamped to [3.5%, 96.5%] on both axes to stay fully visible
- **Clipping:** `overflow: hidden` on spectrum/hue containers as failsafe

### Color Conversion
- **Input:** Hex format (`#RRGGBB`)
- **Internal:** HSL (hue 0-360, saturation 0-100, lightness 0-100)
- **Output:** Hex format via `onChange` callback
- **Spectrum mapping:** Saturation (X-axis), Lightness inverse (Y-axis)


