/**
 * @file components/Menu/MenuItem.tsx
 * MenuItem component - child item within a Menu
 */

import React, { useCallback, useMemo, useId, forwardRef } from 'react';
import type { NavigationItem, SecurityContext } from '../../types';
import { isMenuItemDisabled, isMenuItemHidden } from '../../utils';

/**
 * MenuItem component props
 */
export interface MenuItemProps {
  /**
   * The navigation item to render
   */
  item: NavigationItem;

  /**
   * Whether this item is currently active
   */
  isActive?: boolean;

  /**
   * Whether this item is focused via keyboard navigation
   */
  isFocused?: boolean;

  /**
   * Whether this item's children are expanded
   */
  isExpanded?: boolean;

  /**
   * Callback when item is clicked
   */
  onItemClick?: (item: NavigationItem) => void;

  /**
   * Callback to toggle expansion
   */
  onToggleExpand?: (itemId: string) => void;

  /**
   * Callback when item receives focus
   */
  onFocus?: (itemId?: string) => void;

  /** Shared state for independently rendered nested items. */
  activeItem?: NavigationItem;
  expandedIds?: ReadonlySet<string>;
  compactRail?: boolean;

  /**
   * Whether to show icons
   */
  showIcons?: boolean;

  /**
   * Whether to show badges
   */
  showBadges?: boolean;

  /**
   * Current nesting depth
   */
  depth?: number;

  /**
   * Maximum nesting depth allowed
   */
  maxDepth?: number;

  /**
   * Security context for permission checking
   */
  security?: SecurityContext;

  /**
   * Function to check access for this item
   */
  canAccess?: (item: NavigationItem) => boolean;

  /**
   * Additional CSS class
   */
  className?: string;

  /**
   * Additional styles
   */
  style?: React.CSSProperties;
}

/**
 * MenuItem Component
 *
 * Individual menu item that can have nested children.
 * Supports icons, badges, keyboard navigation, and permission-based access.
 *
 * @example
 * ```tsx
 * <MenuItem
 *   item={menuItem}
 *   isActive={true}
 *   onItemClick={handleClick}
 *   depth={0}
 * />
 * ```
 */
export const MenuItem = forwardRef<HTMLLIElement, MenuItemProps>(
  (
    {
      item,
      isActive = false,
      isFocused = false,
      isExpanded = false,
      onItemClick,
      onToggleExpand,
      onFocus,
      activeItem,
      expandedIds,
      compactRail = false,
      showIcons = true,
      showBadges = true,
      depth = 0,
      maxDepth = 5,
      security,
      canAccess,
      className = '',
      style,
    },
    ref
  ) => {
    const isDisabled = isMenuItemDisabled(item);
    const isHidden = isMenuItemHidden(item);
    const submenuId = useId();
    const hasChildren = useMemo(
      () => (item.children?.length || 0) > 0 && depth < (maxDepth || 5),
      [item.children, depth, maxDepth]
    );

    // Check access permission
    const canAccessItem = useMemo(() => {
      if (canAccess) {
        return canAccess(item);
      }
      return true;
    }, [canAccess, item]);

    // Handle click
    const handleClick = useCallback(
      (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (isDisabled) {
          e.preventDefault();
          return;
        }

        if (!item.href) e.preventDefault();
        item.onClick?.(item);
        onItemClick?.(item);
      },
      [item, isDisabled, onItemClick]
    );

    // Handle focus
    const handleFocus = useCallback(() => {
      onFocus?.(item.id);
    }, [item.id, onFocus]);

    // Handle blur
    const handleBlur = useCallback(() => {
      onFocus?.(undefined);
    }, [onFocus]);

    if (!canAccessItem || isHidden) return null;

    const compactLabel = showIcons && item.icon ? item.icon : Array.from(item.label.trim())[0]?.toLocaleUpperCase() || "?";

    return (
      <li
        ref={ref}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !isExpanded || !hasChildren || !onToggleExpand || isDisabled) return;
          const control = event.currentTarget.querySelector<HTMLButtonElement>(
            ':scope > .nav-menu-item__disclosure, :scope > .nav-menu-item__controls > button, :scope > .nav-menu-item__rail-controls > button'
          );
          if (!control) return;
          event.preventDefault();
          event.stopPropagation();
          control.focus();
          onToggleExpand(item.id);
        }}
        className={`nav-menu-item nav-component ${isActive ? 'nav-menu-item--active' : ''} ${
          isFocused ? 'nav-menu-item--focused' : ''
        } ${isDisabled ? 'nav-menu-item--disabled' : ''} ${
          hasChildren ? 'nav-menu-item--expandable' : ''
        } ${isExpanded ? 'nav-menu-item--expanded' : ''} ${className}`}
        style={style}
      >
        {compactRail ? (
          <div className="nav-menu-item__controls nav-menu-item__rail-controls">
            {hasChildren ? (
              <button type="button" className="nav-menu-item__link nav-menu-item__rail-control"
                aria-label={item.label} title={item.label} aria-expanded={isExpanded}
                aria-controls={isExpanded ? submenuId : undefined} disabled={isDisabled}
                onFocus={handleFocus} onBlur={handleBlur} onClick={() => onToggleExpand?.(item.id)}>
                <span aria-hidden="true">{compactLabel}</span>
              </button>
            ) : (
              <a className="nav-menu-item__link nav-menu-item__rail-control" href={isDisabled ? undefined : item.href || '#'}
                aria-label={item.label} title={item.label} aria-disabled={isDisabled} aria-current={isActive ? 'page' : undefined}
                onClick={handleClick} onFocus={handleFocus} onBlur={handleBlur}>
                <span aria-hidden="true">{compactLabel}</span>
              </a>
            )}
          </div>
        ) : hasChildren && !item.href ? (
          // Disclosure button for expandable items without links
          <button
            type="button"
            className="nav-menu-item__link nav-menu-item__disclosure"
            onClick={(e) => {
              e.preventDefault();
              if (!isDisabled && onToggleExpand) {
                onToggleExpand(item.id);
              }
            }}
            onFocus={handleFocus}
            onBlur={handleBlur}
            aria-expanded={isExpanded}
            aria-controls={isExpanded ? submenuId : undefined}
            aria-disabled={isDisabled}
            disabled={isDisabled}
          >
            <span className="nav-menu-item__content">
              {showIcons && item.icon && (
                <span className="nav-menu-item__icon" aria-hidden="true">
                  {item.icon}
                </span>
              )}

              <span className="nav-menu-item__label">{item.label}</span>

              {showBadges && item.badge && (
                <span className="nav-menu-item__badge" role="status">
                  {item.badge}
                </span>
              )}
            </span>

            <span
              className="nav-menu-item__chevron"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                width="1em"
                height="1em"
                fill="currentColor"
              >
                <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
              </svg>
            </span>
          </button>
        ) : (
          // Link for navigable items - chevron button is sibling when children exist
          <div className="nav-menu-item__controls">
            <a
              href={isDisabled ? undefined : item.href || '#'}
              tabIndex={isDisabled ? -1 : undefined}
              className="nav-menu-item__link"
              onClick={handleClick}
              onFocus={handleFocus}
              onBlur={handleBlur}
              aria-current={isActive ? 'page' : undefined}
              aria-disabled={isDisabled}
            >
              <span className="nav-menu-item__content">
                {showIcons && item.icon && (
                  <span className="nav-menu-item__icon" aria-hidden="true">
                    {item.icon}
                  </span>
                )}

                <span className="nav-menu-item__label">{item.label}</span>

                {showBadges && item.badge && (
                  <span className="nav-menu-item__badge" role="status">
                    {item.badge}
                  </span>
                )}
              </span>
            </a>

            {hasChildren && (
              <button
                type="button"
                className="nav-menu-item__chevron nav-menu-item__chevron-button"
                aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${item.label}`}
                aria-expanded={isExpanded}
                aria-controls={isExpanded ? submenuId : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isDisabled && onToggleExpand) {
                    onToggleExpand(item.id);
                  }
                }}
                onFocus={handleFocus}
                onBlur={handleBlur}
                disabled={isDisabled}
                aria-disabled={isDisabled}
                tabIndex={0}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="1em"
                  height="1em"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
                </svg>
              </button>
            )}
          </div>
        )}

        {hasChildren && isExpanded && item.children && (
          <ul id={submenuId} className={`nav-menu-item__submenu ${compactRail ? 'nav-menu-item__rail-submenu' : ''}`} role="list">
            {compactRail && item.href && !isDisabled && (
              <li><a className="nav-menu-item__link nav-menu-item__rail-control" href={item.href} title={item.label}
                aria-label={item.label} aria-current={isActive ? 'page' : undefined} onClick={handleClick}>
                <span aria-hidden="true">{compactLabel}</span>
              </a></li>
            )}
            {item.children.map((child) => (
              <MenuItem
                key={child.id}
                item={child}
                isActive={activeItem?.id === child.id}
                isExpanded={expandedIds?.has(child.id)}
                activeItem={activeItem}
                expandedIds={expandedIds}
                compactRail={compactRail}
                onItemClick={onItemClick}
                onToggleExpand={onToggleExpand}
                onFocus={onFocus}
                showIcons={showIcons}
                showBadges={showBadges}
                depth={(depth || 0) + 1}
                maxDepth={maxDepth}
                security={security}
                canAccess={canAccess}
              />
            ))}
          </ul>
        )}
      </li>
    );
  }
);

MenuItem.displayName = 'MenuItem';

export default MenuItem;
