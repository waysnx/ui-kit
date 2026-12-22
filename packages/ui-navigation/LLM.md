# @waysnx/ui-navigation — AI Agent Guide

> **Part of the WaysNX UI Kit.** Full integration guide: see [`@waysnx/ui-kit` LLM.md](https://www.npmjs.com/package/@waysnx/ui-kit).

---

## ⭐ What this package does

Enterprise navigation framework — menus, sidebars, breadcrumbs, command palette, workspace switching, and more. Networking-agnostic: you provide menu data, the components handle rendering, keyboard navigation, and accessibility.

---

## Package info

- **npm:** `@waysnx/ui-navigation` v1.1.0 (companion package — NOT included in `@waysnx/ui-kit` meta)
- **Install:** `npm install @waysnx/ui-navigation`
- **Peer deps:** `react >=18`, `react-dom >=18`
- **CSS (required):** `import '@waysnx/ui-navigation/dist/index.css'`

---

## Provider

Wrap your app with `NavigationProvider` to enable hooks:

```tsx
import { NavigationProvider } from '@waysnx/ui-navigation';
<NavigationProvider menuItems={menuConfig}>
  <App />
</NavigationProvider>
```

---

## Exported components

| Component | Purpose |
|-----------|---------|
| `Menu` | Horizontal/vertical menu |
| `MenuItemComponent` | Individual menu item |
| `Sidebar` | Collapsible sidebar — supports `colorScheme: 'dark' \| 'light'` for independent theming |
| `Navbar` | Top navigation bar |
| `Header` | App header with logo/nav |
| `Breadcrumb` | Breadcrumb trail |
| `ContextMenu` | Right-click context menu |
| `MegaMenu` | Multi-column dropdown menu |
| `TreeMenu` | Hierarchical tree navigation |
| `Tabs` | Navigation tabs |
| `Drawer` | Navigation drawer |
| `CommandPalette` | Cmd+K command launcher — fuzzy search, category grouping, keyboard nav, recent commands |
| `SearchNavigation` | Global search with categories |
| `UserMenu` | User avatar dropdown |
| `NotificationCenter` | Notification bell + panel |
| `WorkspaceSwitcher` | Workspace/org selector |
| `QuickActions` | Floating action shortcuts |
| `StepNavigation` | Step-by-step navigation |
| `FavoritesMenu` | Bookmarked items |
| `RecentItems` | Recently accessed items |

## Hooks

`useNavigation`, `useSidebar`, `useMenu`, `useTabs`, `useDrawer`, `useBreadcrumb`, `useWorkspace`, `useCommandPalette`

## Utilities

`createMenu`, `flattenMenu`, `findMenuItem`, `buildBreadcrumb`, `filterMenuByPermissions`

---

## Key Props

### Sidebar — `colorScheme`

```tsx
colorScheme?: 'light' | 'dark';  // default: undefined (inherits app theme)
```

Renders sidebar with independent dark/light colors regardless of app theme. Uses scoped CSS variables via `data-color-scheme` attribute.

```tsx
<Sidebar items={menuItems} colorScheme="dark" />
```

### CommandPalette — Category Grouping

Commands with a `category` field are grouped with section headers:

```tsx
const commands: Command[] = [
  { id: '1', title: 'New File', category: 'Files', action: () => {} },
  { id: '2', title: 'New Folder', category: 'Files', action: () => {} },
  { id: '3', title: 'Search Users', category: 'Users', action: () => {} },
];
// Renders grouped: "FILES" header → New File, New Folder | "USERS" header → Search Users
```

**Keyboard:** `Ctrl+K` / `Cmd+K` to open, `↑↓` navigate, `Enter` select, `Escape` close. Backspace and all input keys work normally.


---

## i18n Keys

Navigation components use the following translation keys internally via `useTranslation()`. Override these by passing custom messages to `<TranslationProvider>`.

| Key | Default (English) | Used in |
|-----|-------------------|---------|
| `general.loading` | "Loading..." | Loading states |
| `navigation.search` | "Search" | Search input label |
| `navigation.noResults` | "No results found" | Empty search results |
| `navigation.noCommands` | "No commands found" | Command palette empty state |
| `navigation.noFavorites` | "No favorites yet" | Favorites empty state |
| `navigation.recentItems` | "Recent items" | Recent items section title |
| `navigation.notifications` | "Notifications" | Notifications panel title |


---

## Accessibility Font Scaling

Menu and Sidebar use shared font-size tokens for several text styles. Component overrides and fixed CSS values may also apply. Check the component stylesheet when integrating accessibility scaling.

## Menu and Sidebar integration

- Use unique item IDs throughout the tree. Supply `activeItem` and update it
  via `onActiveChange` for controlled page selection.
- Parents with URLs render a navigation link and a separate disclosure button.
  Parents without URLs render a disclosure button. Expansion is independent
  at each depth. `maxDepth` defaults to 5.
- Use Tab/Shift+Tab for focus and native button activation for Enter/Space.
  `keyboardNav` is retained for compatibility and does not enable arrow keys.
- Icons are optional. `compactRail` renders icons or label initials with
  accessible names. Sidebar enables it for desktop collapse.
- Sidebar supports controlled `collapsed`, uncontrolled `defaultCollapsed`,
  legacy initial `isCollapsed`, and optional uncontrolled persistence.
- Mobile opening is independent of desktop collapse. Configure
  `mobileBreakpoint` and `overlay` as needed. Numeric widths are pixels.

## Theme and spacing overrides

Import the package stylesheet. Override CSS custom properties on a container
around the component, or on the component via its `className`. Component-specific
properties take precedence over the corresponding shared theme fallbacks.
Density classes set row padding and font size on the menu itself. Override
those properties on the menu element with a more specific selector.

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
| `--nav-menu-submenu-indent-step` | Additional indentation at each deeper level |
| `--nav-menu-content-gap` | Gap within row content |
| `--nav-menu-item-radius` | Row corner radius |
| `--nav-menu-font-size` | Row font size |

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
inherited shared values. The embedded menu receives the explicit scheme. Menu dark properties can
override shared sidebar colors, so check both palettes when customizing dark
mode. The light scheme sets a fixed light palette on the sidebar.

Use `expandedWidth` and `collapsedWidth` for dimensions. The sidebar also
uses `--wx-nav-transition` for its width transition and `--wx-overlay-bg`
for the mobile backdrop. Header and content padding are internal CSS values.

When generating integrations, import the package CSS, preserve unique item IDs, and use CSS variables for supported overrides. Do not invent props for padding or colors.
