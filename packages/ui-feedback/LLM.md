# @waysnx/ui-feedback — AI Agent Guide

> **Part of the WaysNX UI Kit.** Full integration guide: see [`@waysnx/ui-kit` LLM.md](https://www.npmjs.com/package/@waysnx/ui-kit).

---

## ⭐ What this package does

Overlay and feedback components — Modal, Toast, Drawer, Tooltip, Badge, Skeleton, Progress, and more. Use these for notifications, loading states, confirmation dialogs, and side panels.

---

## Package info

- **npm:** `@waysnx/ui-feedback` v1.1.0
- **Peer deps:** `react >=18`
- **CSS (required):** `import '@waysnx/ui-feedback/dist/index.css'`

---

## Exported components

| Component | Key props | Purpose |
|-----------|-----------|---------|
| `Modal` | `open` (req), `onClose` (req), `title?`, `ariaLabel?`, `ariaLabelledBy?`, `children` | Dialog overlay |
| `ConfirmDialog` | `open`, `onClose`, `onConfirm`, `title?`, `message?` | Confirmation prompt |
| `Drawer` | `open` (req), `onClose` (req), `position?` | Slide-in panel |
| `Tooltip` | `content`, `position?` (`'top'\|'bottom'\|'left'\|'right'`) | Hover info |
| `Badge` | `count?`, `variant?` | Notification dot/count |
| `Alert` | `severity?`, `message?`, `children?`, `closable?`, `duration?`, `onClose?` | Inline alert with auto-dismiss |
| `EmptyState` | `title?`, `description?`, `icon?` | Empty content placeholder |
| `Skeleton` | `width?`, `height?`, `variant?` | Loading placeholder |
| `Progress` | `value`, `max?` | Progress bar |
| `CircularProgress` | `value`, `size?` | Circular progress |
| `Spinner` | `size?` | Loading spinner |

## Modal accessible names

Use a visible `title` when possible. For a dialog without a title, supply a descriptive, localized `ariaLabel` string.

```tsx
<Modal open={open} onClose={onClose} ariaLabel="Edit profile">
  <ProfileForm />
</Modal>
```

An optional `ariaLabelledBy` string takes priority over the title. Pass the ID of an existing text label, or multiple IDs separated by spaces. Otherwise the visible title takes priority over `ariaLabel`. If all three are absent or blank, the name defaults to "Dialog".

React's `useId()` gives each instance unique title and description IDs that stay stable across rerenders. The body supplies the description through `aria-describedby` and is separate from the name.

## Alert

**New features:** Auto-dismiss with configurable duration, manual dismiss via close button, severity-based roles and icons.

```tsx
import { Alert } from '@waysnx/ui-feedback';

// Simple message with auto-dismiss
<Alert severity="success" message="Saved!" duration={3000} />

// With children and callback
<Alert severity="error" onClose={handleDismiss}>
  Error message here
</Alert>

// No close button
<Alert severity="info" message="Persistent alert" closable={false} />

// Legacy API still works
<Alert type="warning">Old-style alert</Alert>
```

**Props:**
- `severity?: 'info' | 'success' | 'warning' | 'error'` — alert type (default: 'info')
- `type?: 'info' | 'success' | 'warning' | 'error'` — backward compatible alias for severity
- `message?: React.ReactNode` — alert content (children takes precedence)
- `children?: React.ReactNode` — alert content (preferred over message)
- `closable?: boolean` — show close button (default: true)
- `duration?: number` — auto-dismiss after N ms (0 = never, default: 0)
- `onClose?: () => void` — callback when dismissed (manual or automatic)
- `className?: string` — additional CSS classes
- `testId?: string` — test ID for the alert element

**Behavior:**
- Close button visible by default for all severities
- Clicking close or timeout triggers `onClose` callback (fires once)
- Unmounting does not trigger `onClose`
- Changing props does not restart timer (except duration)
- Changing duration to 0 cancels the timer
- Negative durations treated as 0

## Toast system

```tsx
import { ToastProvider, useToast } from '@waysnx/ui-feedback';

// Wrap your app (required):
<ToastProvider position="top-right">
  <App />
</ToastProvider>

// Use anywhere inside the provider:
function MyComponent() {
  const toast = useToast();
  toast.success('Saved!');
  toast.error('Failed');
  toast.info('Note');
  toast.warning('Careful');
}
```

> ⚠️ `useToast()` throws if used outside `<ToastProvider>`.

Types: `ToastType` = `'success' | 'error' | 'info' | 'warning'`; `ToastPosition` for provider placement.

---

## Usage example

```tsx
import { useState } from 'react';
import { Modal, Alert, ToastProvider, useToast } from '@waysnx/ui-feedback';
import { Button } from '@waysnx/ui-core';
import '@waysnx/ui-feedback/dist/index.css';

function Example() {
  const [open, setOpen] = useState(false);
  const toast = useToast();

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open Modal</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Confirm">
        <Alert severity="warning" message="Are you sure?" closable={false} />
        <Button variant="primary" onClick={() => { toast.success('Done!'); setOpen(false); }}>
          Yes
        </Button>
      </Modal>
    </>
  );
}
```


---

## i18n Keys

Feedback components use the following translation keys internally via `useTranslation()`. Override these by passing custom messages to `<TranslationProvider>`.

| Key | Default (English) | Used in |
|-----|-------------------|---------|
| `alert.close` | "Close alert" | Alert close button aria-label |
| `modal.close` | "Close modal" | Modal close button aria-label |
| `confirm.confirm` | "Confirm" | ConfirmDialog confirm button |
| `confirm.cancel` | "Cancel" | ConfirmDialog cancel button |
| `toast.close` | "Close notification" | Toast close button aria-label |
| `toast.successNotification` | "Success notification" | Toast success aria-label |
| `toast.errorNotification` | "Error notification" | Toast error aria-label |
| `toast.infoNotification` | "Info notification" | Toast info aria-label |
| `toast.warningNotification` | "Warning notification" | Toast warning aria-label |
| `drawer.close` | "Close drawer" | Drawer close button aria-label |

Modal and Drawer share focus management and scroll locking. Nested overlays retain the body scroll lock until the last locking overlay closes. Escape applies to the topmost overlay.
