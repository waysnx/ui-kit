/**
 * @file components/ContextMenu/ContextMenu.tsx
 * ContextMenu component for right-click context menus
 */

import React, { useState, useRef, useEffect, useLayoutEffect, useImperativeHandle, forwardRef } from 'react';
import type { NavigationItem } from '../../types';
import type { SecurityContext } from '../../types';
import { canAccessItem, filterMenuByPermissions } from '../../utils';
import './context-menu.css';

/**
 * Position of the context menu
 */
export type ContextMenuPosition = {
  x: number;
  y: number;
};

/**
 * ContextMenu component props
 */
export interface ContextMenuProps {
  /**
   * Menu items to display
   */
  items: NavigationItem[];

  /**
   * Callback when item is clicked
   */
  onItemClick?: (item: NavigationItem) => void;

  /**
   * Security context for permission-based filtering
   */
  security?: SecurityContext;

  /**
   * Component density
   */
  density?: 'compact' | 'normal' | 'spacious';

  /**
   * Theme variant
   */
  variant?: 'default' | 'minimal' | 'elevated';

  /**
   * Additional CSS class
   */
  className?: string;

  /**
   * Additional styles
   */
  style?: React.CSSProperties;

  /**
   * Whether to show icons
   */
  showIcons?: boolean;

  /**
   * Whether to show badges
   */
  showBadges?: boolean;

  /**
   * Maximum depth for nested items
   */
  maxDepth?: number;

  /**
   * Keyboard navigation enabled
   */
  keyboardNav?: boolean;

  /**
   * Accessible label for menu
   */
  ariaLabel?: string;

  /**
   * Callback when context menu is opened
   */
  onOpen?: (position: ContextMenuPosition) => void;

  /**
   * Callback when context menu is closed
   */
  onClose?: () => void;

  /**
   * Whether menu is visible
   */
  isOpen?: boolean;

  /**
   * Menu position
   */
  position?: ContextMenuPosition;

  /**
   * Offset from mouse position
   */
  offset?: { x: number; y: number };

  /**
   * Whether to close menu on item click
   */
  closeOnItemClick?: boolean;

  /**
   * Viewport padding to prevent menu overflow
   */
  viewportPadding?: number;
}

/**
 * ContextMenu Component
 *
 * Right-click context menu with support for nested items, keyboard navigation,
 * and intelligent positioning to prevent viewport overflow.
 *
 * @example
 * ```tsx
 * const [contextMenu, setContextMenu] = useState<ContextMenuPosition | null>(null);
 *
 * return (
 *   <>
 *     <div onContextMenu={(e) => {
 *       e.preventDefault();
 *       setContextMenu({ x: e.clientX, y: e.clientY });
 *     }}>
 *       Right-click here
 *     </div>
 *     {contextMenu && (
 *       <ContextMenu
 *         items={menuItems}
 *         position={contextMenu}
 *         isOpen={true}
 *         onItemClick={handleMenuClick}
 *         onClose={() => setContextMenu(null)}
 *       />
 *     )}
 *   </>
 * );
 * ```
 */
export const ContextMenu = forwardRef<HTMLDivElement, ContextMenuProps>(({
  items, onItemClick, security, density = 'normal', variant = 'default', className = '',
  style, showIcons = true, showBadges = true, maxDepth = 5, keyboardNav = true,
  ariaLabel = 'Context menu', onOpen, onClose, isOpen = false, position,
  offset, closeOnItemClick = true, viewportPadding = 8,
}, ref) => {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [focused, setFocused] = useState<string>();
  const [coords, setCoords] = useState<ContextMenuPosition>();
  const menu = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onOpen, onClose });
  callbacks.current = { onOpen, onClose };
  useImperativeHandle(ref, () => menu.current!, [isOpen]);

  const source = security ? filterMenuByPermissions(items, security) : items;
  const rows: { item: NavigationItem; depth: number; parent?: string }[] = [];
  function visit(list: NavigationItem[], depth: number, parent?: string) {
    for (const item of list) {
      if (item.hidden || item.isDivider || (security && !canAccessItem(item, security))) continue;
      rows.push({ item, depth, parent });
      if (expanded.has(item.id) && item.children && depth < maxDepth) visit(item.children, depth + 1, item.id);
    }
  }
  visit(source, 0);
  const enabled = rows.filter(row => !row.item.disabled);
  const x = position?.x, y = position?.y, dx = offset?.x ?? 0, dy = offset?.y ?? 0;

  useLayoutEffect(() => {
    if (!isOpen || x === undefined || y === undefined || !menu.current) return;
    const rect = menu.current.getBoundingClientRect();
    const next = {
      x: Math.max(viewportPadding, Math.min(x + dx, window.innerWidth - rect.width - viewportPadding)),
      y: Math.max(viewportPadding, Math.min(y + dy, window.innerHeight - rect.height - viewportPadding)),
    };
    setCoords(prev => prev?.x === next.x && prev.y === next.y ? prev : next);
  }, [isOpen, x, y, dx, dy, viewportPadding, expanded]);

  useEffect(() => {
    if (!isOpen || x === undefined || y === undefined) { setExpanded(new Set()); setFocused(undefined); return; }
    const node = menu.current;
    const opener = document.activeElement as HTMLElement | null;
    callbacks.current.onOpen?.({ x, y });
    let restore = true;
    const outside = (event: MouseEvent) => {
      if (node && !node.contains(event.target as Node)) { restore = false; callbacks.current.onClose?.(); }
    };
    document.addEventListener('mousedown', outside);
    return () => {
      document.removeEventListener('mousedown', outside);
      if (restore && (node?.contains(document.activeElement) || document.activeElement === document.body) && opener?.isConnected) opener.focus();
    };
  }, [isOpen, x, y]);

  useEffect(() => {
    if (!isOpen || !keyboardNav || !menu.current) return;
    const buttons = Array.from(menu.current.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'));
    const target = buttons.find(el => el.dataset.itemId === focused) ?? buttons[0];
    target?.focus();
  }, [isOpen, keyboardNav, focused, coords, expanded]);

  function toggle(id: string, open: boolean) {
    setExpanded(prev => { const next = new Set(prev); if (open) next.add(id); else next.delete(id); return next; });
  }
  function activate(item: NavigationItem) {
    if (item.disabled) return;
    if (item.children?.length && rows.find(row => row.item.id === item.id)!.depth < maxDepth) {
      toggle(item.id, !expanded.has(item.id));
      return;
    }
    item.onClick?.(item);
    onItemClick?.(item);
    if (closeOnItemClick) onClose?.();
  }
  function keyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose?.(); return; }
    if (!keyboardNav || !enabled.length) return;
    const index = enabled.findIndex(row => row.item.id === focused);
    let target: string | undefined;
    switch (e.key) {
      case 'ArrowDown': target = enabled[(index + 1) % enabled.length]?.item.id; break;
      case 'ArrowUp': target = enabled[(index - 1 + enabled.length) % enabled.length]?.item.id; break;
      case 'Home': target = enabled[0].item.id; break;
      case 'End': target = enabled[enabled.length - 1].item.id; break;
      case 'ArrowRight': {
        const row = enabled[index];
        if (row?.item.children?.length && row.depth < maxDepth) {
          if (!expanded.has(row.item.id)) toggle(row.item.id, true);
          else target = enabled.find(child => child.parent === row.item.id)?.item.id;
        }
        break;
      }
      case 'ArrowLeft': {
        const row = enabled[index];
        if (row && expanded.has(row.item.id)) toggle(row.item.id, false);
        else if (row?.parent) { target = row.parent; toggle(row.parent, false); }
        break;
      }
      case ' ':
        if ((e.target as HTMLElement).tagName === 'A') { e.preventDefault(); (e.target as HTMLElement).click(); }
        return;
      case 'Enter': return;
      default: return;
    }
    e.preventDefault();
    if (target) setFocused(target);
  }
  if (!isOpen || x === undefined || y === undefined) return null;
  return <div ref={menu} className={'nav-context-menu nav-context-menu--' + density + ' nav-context-menu--' + variant + ' nav-component ' + className}
    role="menu" aria-label={ariaLabel} onKeyDown={keyDown}
    style={{ ...style, position: 'fixed', left: coords?.x ?? x, top: coords?.y ?? y, zIndex: 1000 }}>
    <ul className="nav-context-menu__list" role="presentation">
      {rows.map(({ item, depth }) => <li key={item.id} role="none" style={{ paddingInlineStart: depth * 16 }}>
        {item.href && !item.children?.length && !item.disabled
          ? <a role="menuitem" data-item-id={item.id} tabIndex={focused === item.id ? 0 : -1} href={item.href}
              className="nav-menu-item__link" onFocus={() => setFocused(item.id)} onClick={() => activate(item)}>{item.label}</a>
          : <button type="button" role="menuitem" data-item-id={item.id} tabIndex={focused === item.id ? 0 : -1}
              className="nav-menu-item__toggle" disabled={item.disabled} aria-disabled={item.disabled || undefined}
              aria-expanded={item.children?.length && depth < maxDepth ? expanded.has(item.id) : undefined}
              onFocus={() => setFocused(item.id)} onClick={() => activate(item)}>
              {showIcons && item.icon && <span aria-hidden="true">{item.icon}</span>}
              {item.label}{showBadges && item.badge != null && <span>{item.badge}</span>}
            </button>}
      </li>)}
    </ul>
  </div>;
});

ContextMenu.displayName = 'ContextMenu';
export default ContextMenu;
