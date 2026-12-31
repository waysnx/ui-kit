# @waysnx/ui-feedback

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide — alerts, notifications, toasts, and user feedback components.

Feedback and overlay components from WaysNX — Modal, Toast, Drawer, Tooltip, Skeleton, Progress, Badge, and more.

## Installation

```bash
npm install @waysnx/ui-feedback @waysnx/ui-i18n@^1.1.0
```

Requires `react` (>=18) as a peer dependency.

If your bundler does not import package CSS automatically, include the stylesheet:

```ts
import "@waysnx/ui-feedback/dist/index.css";
```

## Overview

`@waysnx/ui-feedback` provides overlay and status components for communicating state and capturing user attention. It covers dialogs, transient notifications, loading and empty states, and inline status indicators.

## Representative exports

- Overlays & dialogs: `Modal`, `ConfirmDialog`, `Drawer`, `Tooltip`
- Notifications: `Toast`, `Alert`, `Badge`
- Status & loading: `Spinner`, `Skeleton`, `Progress`, `CircularProgress`, `EmptyState`

See the documentation site for the complete, authoritative export and prop reference.

## Usage

### Modal accessible names

Use a visible `title` when possible. For a dialog without a title, supply a descriptive, localized `ariaLabel` string.

```tsx
<Modal open={open} onClose={onClose} ariaLabel="Edit profile">
  <ProfileForm />
</Modal>
```

An optional `ariaLabelledBy` string takes priority over the title. Pass the ID of an existing text label, or multiple IDs separated by spaces. Otherwise the visible title takes priority over `ariaLabel`. If all three are absent or blank, the name defaults to "Dialog".

React's `useId()` gives each instance unique title and description IDs that stay stable across rerenders. The body supplies the description through `aria-describedby` and is separate from the name.

### Alert with auto-dismiss

```tsx
import { Alert } from "@waysnx/ui-feedback";

export function Example() {
  return (
    <Alert 
      severity="success" 
      message="Saved successfully." 
      duration={3000}
    />
  );
}
```

### Alert with children

```tsx
import { Alert } from "@waysnx/ui-feedback";

export function Example() {
  return (
    <Alert severity="info">
      Your changes have been saved.
    </Alert>
  );
}
```

### Alert with callback

```tsx
import { useState } from "react";
import { Alert } from "@waysnx/ui-feedback";

export function Example() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <Alert 
      severity="warning" 
      message="This action cannot be undone."
      onClose={() => setDismissed(true)}
    />
  );
}
```

### Alert without close button

```tsx
import { Alert } from "@waysnx/ui-feedback";

export function Example() {
  return (
    <Alert 
      severity="error" 
      message="Unable to save." 
      closable={false}
    />
  );
}
```

## Documentation

Full component and API reference: https://uikit.waysnx.tech

Drawer uses the shared ConfiguredDrawer implementation. The existing open, size and closeOnBackdrop props remain supported.

Modal and Drawer share focus management and scroll locking. Nested overlays retain the body scroll lock until the last locking overlay closes. Escape applies to the topmost overlay.
