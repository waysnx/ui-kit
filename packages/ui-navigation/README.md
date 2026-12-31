# @waysnx/ui-navigation

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide — navigation components (menus, breadcrumbs, tabs).

Enterprise-grade navigation framework from WaysNX — menus, sidebars, breadcrumbs, and advanced navigation patterns.

## Installation

```bash
npm install @waysnx/ui-navigation @waysnx/ui-i18n@^1.1.0
```

Requires `react` and `react-dom` (>=18) as peer dependencies.

If your bundler does not import package CSS automatically, include the stylesheet:

```ts
import "@waysnx/ui-navigation/dist/index.css";
```

## Overview

`@waysnx/ui-navigation` provides application-shell and navigation components, from primary menus and sidebars to command palettes and breadcrumbs. A `NavigationProvider` and a set of hooks support shared navigation state.

## Representative exports

- Menus & bars: `Menu`, `Navbar`, `Header`, `Sidebar`, `MegaMenu`, `TreeMenu`, `ContextMenu`, `UserMenu`
- Navigation patterns: `Breadcrumb`, `Tabs`, `Drawer`, `CommandPalette`, `SearchNavigation`, `StepNavigation`, `WorkspaceSwitcher`, `QuickActions`, `FavoritesMenu`, `RecentItems`, `NotificationCenter`
- Provider & hooks: `NavigationProvider`, `useNavigation`, `useSidebar`, `useMenu`, `useTabs`, `useDrawer`, `useBreadcrumb`, `useWorkspace`, `useCommandPalette`

See the documentation site for the complete, authoritative export and prop reference.

## Usage

```tsx
import { NavigationProvider, Breadcrumb } from "@waysnx/ui-navigation";

const items = [
  { id: "home", label: "Home", href: "/" },
  { id: "settings", label: "Settings" },
];

export function Example() {
  return (
    <NavigationProvider>
      <Breadcrumb items={items} />
    </NavigationProvider>
  );
}
```

## Documentation

Full component and API reference: https://uikit.waysnx.tech

## Menu and Sidebar navigation

```tsx
import { Menu, Sidebar } from '@waysnx/ui-navigation';

const items = [
  { id: 'workspace', label: 'Workspace', children: [
    { id: 'projects', label: 'Projects', href: '/projects' },
  ] },
];

export function Example() {
  return (
    <div className="app-navigation">
      <Menu items={items} defaultExpandedIds={['workspace']} />
      <Sidebar items={items} defaultCollapsed={false} persistState storageKey="app-sidebar" />
    </div>
  );
}
```

Use unique IDs across the tree. Pass a `NavigationItem` object as `activeItem`
and update it through `onActiveChange` to mark the current page. Only that item's control is marked
active. A parent with an `href` has a separate expand button. A parent without
an `href` acts as a disclosure button. Tab and Shift+Tab move between controls,
and Enter or Space activates buttons.

The default maximum depth is 5. Set `maxDepth` to limit expansion. Icons are
optional. A collapsed sidebar displays an icon or the first letter of the label,
with the full accessible name available on each control. Nested controls remain
expandable. `compactRail` also enables this presentation on a standalone Menu.

On small screens Sidebar uses an open/close trigger. Set `mobileBreakpoint`
to a CSS length such as `'768px'` and `overlay` to control the backdrop.
Escape closes the mobile navigation. Desktop collapse state is independent of
the mobile open state. Numeric widths are interpreted as pixels.

`collapsed` controls the desktop state with `onCollapseChange`. Use
`defaultCollapsed` for an uncontrolled initial state. The legacy
`isCollapsed` remains an initial value. `persistState` restores and saves
uncontrolled state under `storageKey`.

## Theme and spacing overrides

Import the package stylesheet. Override CSS custom properties on a container
around the component, or on the component via its `className`. Component-specific
properties take precedence over the corresponding shared theme fallbacks.

| Property | Controls |
| --- | --- |
| `--nav-menu-bg` | Menu surface, falling back to `--wx-color-surface` |
| `--nav-menu-text` | Menu text, falling back to `--wx-color-text` |
| `--nav-menu-border` | Border on the default variant and applicable popups |
| `--nav-menu-item-text` | Row text |
| `--nav-menu-item-hover-bg` / `--nav-menu-item-hover-text` | Row hover colors |
| `--nav-menu-item-active-bg` / `--nav-menu-item-active-text` | Active row colors |
| `--nav-menu-item-active-border` | Active indicator color |
| `--nav-menu-item-padding` | Row padding |
| `--nav-menu-submenu-indent` | First nested indentation |
| `--nav-menu-submenu-indent-step` | Additional indentation at deeper levels |
| `--nav-menu-content-gap` | Gap within row content |
| `--nav-menu-item-radius` | Row corner radius |
| `--nav-menu-font-size` | Row font size |

Menu density classes set row padding on the menu element. Override it on that element with a more specific selector, as shown below.

Dark system mode uses separate properties such as `--nav-menu-bg-dark`,
`--nav-menu-text-dark`, `--nav-menu-item-text-dark`,
`--nav-menu-item-hover-bg-dark` and `--nav-menu-item-active-bg-dark`.
Set these too if customizing the system-dark appearance.

```css
.app-navigation {
  --nav-menu-bg: #ffffff;
  --nav-menu-text: #1e293b;
  --nav-menu-item-text: #1e293b;
  --nav-menu-item-hover-bg: #f1f5f9;
  --nav-menu-item-active-bg: #e2e8f0;
  --nav-menu-item-active-text: #1e293b;
  --nav-menu-submenu-indent: 1rem;
  --nav-menu-submenu-indent-step: 1rem;
}
.app-navigation .nav-menu {
  --nav-menu-item-padding: 0.5rem 1rem;
}
@media (prefers-color-scheme: dark) {
  .app-navigation {
    --nav-menu-bg-dark: #0f172a;
    --nav-menu-text-dark: #e2e8f0;
    --nav-menu-item-text-dark: #e2e8f0;
    --nav-menu-item-hover-bg-dark: #1e293b;
    --nav-menu-item-active-bg-dark: #334155;
    --nav-menu-item-active-text-dark: #f8fafc;
  }
}
```

## Sidebar theme overrides

Without an explicit color scheme, the sidebar uses shared properties such as
`--wx-color-surface`, `--wx-color-text`, `--wx-color-text-muted`,
`--wx-color-surface-hover` and `--wx-color-border`. Scope overrides to a
container around the sidebar. Its embedded Menu also supports the Menu
properties documented in menu.md.

For `colorScheme="dark"`, customize the scoped dark palette with these properties.

| Property | Controls |
| --- | --- |
| `--nav-sidebar-dark-bg` | Sidebar background |
| `--nav-sidebar-dark-surface` | Alternate surface |
| `--nav-sidebar-dark-hover` | Toggle hover surface |
| `--nav-sidebar-dark-text` | Main text |
| `--nav-sidebar-dark-text-muted` | Muted text |
| `--nav-sidebar-dark-border` | Border |

```css
.app-navigation {
  --nav-sidebar-dark-bg: #111827;
  --nav-sidebar-dark-surface: #1f2937;
  --nav-sidebar-dark-hover: #374151;
  --nav-sidebar-dark-text: #f9fafb;
  --nav-sidebar-dark-text-muted: #cbd5e1;
  --nav-sidebar-dark-border: #374151;
}
```

```tsx
<div className="app-navigation">
  <Sidebar items={items} colorScheme="dark" />
</div>
```

The explicit scheme sets shared color properties on the sidebar, overriding
inherited shared values. The embedded Menu uses its own dark properties for
`colorScheme="dark"` and for system dark mode when no light scheme is set.
To match a custom dark sidebar palette, also set the menu dark properties
shown above on the same container. The light scheme sets a fixed light palette
on the sidebar in the supplied stylesheet.

Use `expandedWidth` and `collapsedWidth` for dimensions. The sidebar also
uses `--wx-nav-transition` for its width transition and `--wx-overlay-bg`
for the mobile backdrop. Header and content padding are internal CSS values.

See the Menu and Sidebar component references in the documentation site for API details.

Drawer, Tabs and Breadcrumb retain their navigation props and use shared implementations from ui-feedback and ui-layout. Install the declared peer dependencies and include the package styles.

ContextMenu supports arrow keys, Home, End, Escape and nested item expansion. It restores focus to the opener on dismissal.
