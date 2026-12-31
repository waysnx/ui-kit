/**
 * @file components/Sidebar/Sidebar.tsx
 * Sidebar component for application navigation
 */

import React, { useState, useCallback, useRef, useEffect, useId, forwardRef } from 'react';
import { Menu } from '../Menu';
import type { MenuProps } from '../Menu';
import './sidebar.css';

/**
 * Sidebar component props
 */
export interface SidebarProps extends Omit<MenuProps, 'role'> {
  /**
   * Logo or brand content
   */
  logo?: React.ReactNode;

  // ========== CONTROLLED MODE ==========
  /**
   * Controlled collapse state (controlled mode)
   * 
   * When provided, the component is in CONTROLLED mode.
   * The component directly renders from this value and does NOT maintain internal state.
   * Consumer MUST provide updated values via onCollapseChange callback.
   * 
   * @example
   * const [collapsed, setCollapsed] = useState(false);
   * <Sidebar collapsed={collapsed} onCollapseChange={setCollapsed} />
   */
  collapsed?: boolean;

  // ========== UNCONTROLLED INITIAL VALUES ==========
  /**
   * Initial collapse state for uncontrolled mode (PREFERRED over isCollapsed)
   * 
   * Used only in UNCONTROLLED mode (when collapsed prop is not provided).
   * Sets the initial internal state value.
   * After mount, component manages state independently.
   * 
   * @default undefined
   * 
   * @example
   * <Sidebar defaultCollapsed={false} onCollapseChange={handleChange} />
   */
  defaultCollapsed?: boolean;

  /**
   * @deprecated Use `collapsed` for controlled mode or `defaultCollapsed` for uncontrolled mode.
   * 
   * Maintained for backward compatibility. In uncontrolled mode, treated as initial value.
   * If both isCollapsed and defaultCollapsed are provided, defaultCollapsed takes precedence.
   * 
   * @example
   * <Sidebar isCollapsed={false} onCollapseChange={handleChange} />
   */
  isCollapsed?: boolean;

  // ========== CALLBACK ==========
  /**
   * Callback when collapse state changes (works in both controlled and uncontrolled modes)
   * 
   * In CONTROLLED mode: 
   *   - Called when user clicks toggle button
   *   - Consumer MUST handle the state update and pass new value via collapsed prop
   *   - Component does NOT update until new collapsed prop received
   * 
   * In UNCONTROLLED mode:
   *   - Called when collapse state changes (via toggle button or programmatically)
   *   - Optional - component manages state independently
   *   - Useful for tracking state changes or external logging
   * 
   * @param isCollapsed - New collapse state
   * 
   * @example
   * // Controlled
   * <Sidebar
   *   collapsed={collapsed}
   *   onCollapseChange={(value) => setCollapsed(value)}
   * />
   * 
   * // Uncontrolled with callback
   * <Sidebar
   *   defaultCollapsed={false}
   *   onCollapseChange={(value) => console.log('Collapsed:', value)}
   * />
   * 
   * // Uncontrolled without callback
   * <Sidebar defaultCollapsed={false} />
   */
  onCollapseChange?: (isCollapsed: boolean) => void;

  /**
   * Whether sidebar is collapsible
   */
  collapsible?: boolean;

  /**
   * Width of sidebar when expanded
   */
  expandedWidth?: string | number;

  /**
   * Width of sidebar when collapsed
   */
  collapsedWidth?: string | number;

  /**
   * Footer content
   */
  footer?: React.ReactNode;

  /**
   * Header content (above logo)
   */
  header?: React.ReactNode;

  /**
   * Position of sidebar
   */
  position?: 'left' | 'right';

  /**
   * Whether to show overlay on mobile
   */
  overlay?: boolean;

  /**
   * Mobile breakpoint for responsive behavior
   */
  mobileBreakpoint?: string;

  /**
   * Persist collapsed state to localStorage (uncontrolled mode only)
   * 
   * In controlled mode, persistence is handled externally by consumer.
   * In uncontrolled mode, enables automatic localStorage persistence.
   * 
   * IMPORTANT: persistState changes do NOT trigger restoration or state changes.
   * State restoration only occurs on initial mount (hydration phase).
   * Changes to persistState, storageKey, or controlled/uncontrolled mode after mount
   * will NOT unexpectedly restore or overwrite user interactions.
   * 
   * Predictable Behavior:
   * - persistState=false → true: Does NOT restore persisted state (mount-only)
   * - storageKey change: Does NOT restore from new key (mount-only)
   * - Controlled → Uncontrolled mode: Not supported (mode must be stable)
   * - Uncontrolled → Controlled mode: Not supported (mode must be stable)
   * 
   * Use Case: If persistence needs to be toggled post-mount, manage state externally
   * in controlled mode instead of changing persistState.
   */
  persistState?: boolean;

  /**
   * Storage key for persistence
   * 
   * IMPORTANT: Changing storageKey after mount does NOT trigger restoration from the
   * new key or clear the old key. This prevents unexpected state restoration that could
   * overwrite user interactions.
   * 
   * Storage key changes are designed to be used only during initial configuration.
   * For dynamic persistence behavior, use controlled mode with external state management.
   */
  storageKey?: string;

  /**
   * Whether to show divider after menu
   */
  showDivider?: boolean;

  /**
   * Color scheme for the sidebar, independent of the app theme.
   * Use 'dark' to render a dark sidebar on a light-themed app.
   * @default undefined (inherits from app theme)
   */
  colorScheme?: 'light' | 'dark';
}

/**
 * Sidebar Component
 * 
 * Provides a collapsible sidebar navigation supporting both controlled 
 * and uncontrolled modes for flexible state management.
 *
 * ## State Precedence (Uncontrolled Mode)
 * When determining the initial collapse state in uncontrolled mode:
 * 1. **Persisted state** - From localStorage (if persistState=true and valid)
 * 2. **defaultCollapsed** - Explicit uncontrolled initial prop
 * 3. **isCollapsed** - Backward compatibility prop
 * 4. **false** - Default fallback
 * 
 * Note: Persisted state takes precedence over initial props after hydration.
 * This means if you have persisted state, toggling the sidebar once and
 * refreshing will restore the toggled state, not the defaultCollapsed value.
 *
 * ## Persistence Configuration Stability
 * 
 * **Key Design Principle:** Changes to `persistState`, `storageKey`, or mode after
 * initial mount will NOT cause unexpected state restoration that could overwrite
 * user interactions. State restoration only occurs during the hydration phase.
 * 
 * Predictable Behavior:
 * - **persistState changes** (false → true): Does NOT restore persisted state
 * - **storageKey changes**: Does NOT restore from new key or clear old key  
 * - **Mode changes**: Switching between controlled/uncontrolled is not supported
 *   (will trigger development warning). Mode must be stable throughout lifetime.
 * 
 * This design prevents footguns where config changes could overwrite user's recent
 * interactions. If dynamic persistence behavior is needed, use controlled mode with
 * external state management instead of changing persistState after mount.
 *
 * ## Mode Stability (Important)
 * Do NOT switch between controlled and uncontrolled modes after mounting.
 * The mode is determined on first render and must remain consistent throughout
 * the component's lifetime. Changing mode will trigger a development warning.
 * 
 * ✓ Correct: Always controlled
 * const [collapsed, setCollapsed] = useState(false);
 * <Sidebar collapsed={collapsed} onCollapseChange={setCollapsed} />
 * 
 * ✓ Correct: Always uncontrolled
 * <Sidebar defaultCollapsed={false} persistState={true} />
 * 
 * ✗ Incorrect: Mode switches based on condition
 * <Sidebar collapsed={condition ? collapsed : undefined} />
 *
 * ## Controlled Mode (External State Management)
 * Use when state is managed externally (Redux, Context, useState, Zustand, etc).
 * The component renders directly from the collapsed prop and does NOT manage internal state.
 * 
 * @example
 * ```tsx
 * // With useState
 * const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
 * 
 * <Sidebar
 *   items={menuItems}
 *   collapsed={sidebarCollapsed}
 *   onCollapseChange={setSidebarCollapsed}
 *   collapsible={true}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // With Redux
 * const collapsed = useSelector(selectSidebarCollapsed);
 * const dispatch = useDispatch();
 * 
 * <Sidebar
 *   items={menuItems}
 *   collapsed={collapsed}
 *   onCollapseChange={(value) => dispatch(setSidebarCollapsed(value))}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // With Zustand
 * const collapsed = useSidebarStore((state) => state.collapsed);
 * const setCollapsed = useSidebarStore((state) => state.setCollapsed);
 * 
 * <Sidebar
 *   items={menuItems}
 *   collapsed={collapsed}
 *   onCollapseChange={setCollapsed}
 * />
 * ```
 *
 * ## Uncontrolled Mode (Internal State Management)
 * Use when the sidebar manages its own state internally (default behavior).
 * The component maintains collapse state independently.
 * Recommended for simple use cases without external state requirements.
 * 
 * @example
 * ```tsx
 * // Simple uncontrolled (internal state only)
 * <Sidebar
 *   items={menuItems}
 *   logo={<Logo />}
 *   collapsible={true}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // Uncontrolled with callback for tracking
 * <Sidebar
 *   items={menuItems}
 *   defaultCollapsed={false}
 *   onCollapseChange={(collapsed) => console.log('Sidebar:', collapsed)}
 *   collapsible={true}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // Uncontrolled with persistence (state precedence example)
 * // Render 1: Sidebar expands (defaultCollapsed=false)
 * // User toggles: Sidebar collapses (persisted to localStorage)
 * // Refresh: Sidebar stays collapsed (persisted state takes precedence)
 * 
 * <Sidebar
 *   items={menuItems}
 *   defaultCollapsed={false}
 *   persistState={true}
 *   storageKey="app-sidebar-collapsed"
 *   collapsible={true}
 * />
 * ```
 *
 * ## Controlled with External Persistence (SSR-Safe)
 * For advanced state management with custom persistence:
 *
 * @example
 * ```tsx
 * // SSR-SAFE: Two-phase hydration pattern
 * // Phase 1: Initialize with safe default (no localStorage access)
 * const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
 *   // Server and initial client render use prop default (prevents hydration mismatch)
 *   if (typeof window === 'undefined') {
 *     return false; // SSR default
 *   }
 *   // On client: start with same default, restore persisted state in useEffect
 *   return false;
 * });
 *
 * // Phase 2: Restore persisted state after hydration
 * useEffect(() => {
 *   if (typeof window === 'undefined') return;
 *   
 *   try {
 *     const saved = localStorage.getItem('sidebar-collapsed');
 *     if (saved) setSidebarCollapsed(JSON.parse(saved));
 *   } catch (e) {
 *     // localStorage not available (sandboxed context)
 *   }
 * }, []); // Single run after mount
 *
 * const handleChange = (collapsed: boolean) => {
 *   setSidebarCollapsed(collapsed);
 *   
 *   // Persist only on client
 *   if (typeof window !== 'undefined') {
 *     try {
 *       localStorage.setItem('sidebar-collapsed', JSON.stringify(collapsed));
 *     } catch (e) {
 *       // Handle quota exceeded or other storage errors
 *       console.warn('Failed to persist sidebar state', e);
 *     }
 *   }
 *   
 *   // Also sync to API, analytics, etc.
 *   trackAnalytics('sidebar_toggled', { collapsed });
 * };
 *
 * <Sidebar
 *   items={menuItems}
 *   collapsed={sidebarCollapsed}
 *   onCollapseChange={handleChange}
 *   collapsible={true}
 * />
 * ```
 *
 * Note: Two-phase hydration prevents SSR mismatches: initialize with prop default on both
 * server and client, then restore persisted state after hydration via useEffect. Always check
 * `typeof window !== 'undefined'` before accessing localStorage to avoid runtime errors in SSR.
 *
 * ## Backward Compatibility
 * The isCollapsed prop is deprecated but fully supported for backward compatibility.
 * It works as initial state in uncontrolled mode with lowest precedence
 * (persisted state, defaultCollapsed take precedence).
 *
 * @example
 * ```tsx
 * // Deprecated (but still works)
 * <Sidebar items={menuItems} isCollapsed={false} />
 * ```
 *
 * For new code, prefer:
 * - `collapsed` prop for controlled mode
 * - `defaultCollapsed` prop for uncontrolled mode
 * 
 * @ref Returns a reference to the underlying `<aside>` element
 */
export const Sidebar = forwardRef<HTMLElement, SidebarProps>(
  (
    {
      items,
      logo,
      collapsed,              // NEW: explicit controlled prop
      defaultCollapsed,       // NEW: explicit uncontrolled initial
      isCollapsed = false,    // EXISTING: backward compatibility
      onCollapseChange,
      collapsible = true,
      expandedWidth = '16rem',
      collapsedWidth = '4rem',
      footer,
      header,
      position = 'left',
      overlay = true,
      mobileBreakpoint = '768px',
      persistState = false,
      storageKey = 'sidebar-collapsed',
      showDivider = true,
      colorScheme,
      className = '',
      style,
      variant = 'default',
      density = 'normal',
      ...menuProps
    },
    ref
  ) => {
    // ========== TOP LEVEL: All useRef declarations ==========
    const sidebarRef = useRef<HTMLElement>(null);
    const initialModeRef = useRef<boolean | undefined>(undefined);

    // ========== MODE DETECTION ==========
    // Controlled mode: collapsed prop is explicitly provided (not undefined)
    const isControlled = collapsed !== undefined;

    // ========== UNCONTROLLED MODE: Initialize Internal State ==========
    // Phase 1: SSR-safe initialization using defaultCollapsed or isCollapsed
    const [internalCollapsed, setInternalCollapsed] = useState<boolean>(() => {
      // Precedence: defaultCollapsed > isCollapsed > false
      if (defaultCollapsed !== undefined) {
        return defaultCollapsed;
      }
      if (isCollapsed !== undefined) {
        return isCollapsed;
      }
      return false;
    });

    // ========== DETERMINE RENDER VALUE ==========
    // In controlled mode: use collapsed prop directly
    // In uncontrolled mode: use internal state
    const renderCollapsed = isControlled ? collapsed : internalCollapsed;

    // Mobile uses a separate overlay state so desktop collapse preferences survive resizing.
    const [isMobile, setIsMobile] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const mobileTriggerRef = useRef<HTMLButtonElement>(null);
    const sidebarId = useId();
    const mobileCloseRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const query = window.matchMedia(`(max-width: ${mobileBreakpoint})`);
      const sync = () => {
        setIsMobile(query.matches);
        if (!query.matches) setMobileOpen(false);
      };
      sync();
      query.addEventListener('change', sync);
      return () => query.removeEventListener('change', sync);
    }, [mobileBreakpoint]);

    const closeMobile = useCallback(() => {
      setMobileOpen(false);

    }, []);
    const wasMobileOpen = useRef(false);
    useEffect(() => {
      if (isMobile && mobileOpen && !wasMobileOpen.current) mobileCloseRef.current?.focus();
      if (wasMobileOpen.current && isMobile && !mobileOpen) mobileTriggerRef.current?.focus();
      wasMobileOpen.current = mobileOpen;
    }, [isMobile, mobileOpen]);
    useEffect(() => {
      if (!isMobile || !mobileOpen) return;
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && !event.defaultPrevented) closeMobile();
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [isMobile, mobileOpen, closeMobile]);

    // ========== MODE CHANGE DETECTION & WARNING ==========
    // Initialize mode on first render
    useEffect(() => {
      if (initialModeRef.current === undefined) {
        initialModeRef.current = isControlled;
      }
    }, []);

    // Warn if mode changes after mount (development only)
    useEffect(() => {
      if (process.env.NODE_ENV === 'development') {
        if (initialModeRef.current !== undefined && initialModeRef.current !== isControlled) {
          console.warn(
            '[Sidebar] Mode change detected after mount. ' +
            'Switching between controlled and uncontrolled modes is unsupported. ' +
            `Changed from ${initialModeRef.current ? 'controlled' : 'uncontrolled'} to ${isControlled ? 'controlled' : 'uncontrolled'}. ` +
            'This indicates a bug in your component logic.'
          );
        }
      }
    }, [isControlled]);

    // ========== UNCONTROLLED MODE: Phase 2 - Restore Persisted State (SSR-safe) ==========
    // Only runs in uncontrolled mode, after hydration
    // IMPORTANT: Mount-only effect ([]) prevents unexpected restoration on dependency changes
    // persistState/storageKey changes cannot override user interactions after hydration
    useEffect(() => {
      if (isControlled) return;  // Skip if controlled
      if (!persistState) return;
      if (typeof window === 'undefined') return;
      
      try {
        const storage = window.localStorage;
        const savedState = storage.getItem(storageKey);
        
        if (savedState !== null) {
          const persisted = JSON.parse(savedState);
          
          // Validate parsed value is boolean before applying
          if (typeof persisted === 'boolean') {
            setInternalCollapsed(persisted);
          } else {
            // Invalid type: retain default state, log warning
            console.warn('[Sidebar] Invalid persisted state (not boolean), using default');
          }
        }
        // If savedState is null, no persisted value exists; keep default
      } catch (e) {
        if (e instanceof SyntaxError) {
          // Malformed JSON: retain default state, log warning
          console.warn('[Sidebar] Failed to parse persisted state (malformed JSON), using default');
        } else {
          // Storage error (SecurityError, unavailable): retain default state, log warning
          console.warn('[Sidebar] Failed to access localStorage, using default state');
        }
      }
    }, []);

    // ========== HANDLE TOGGLE (Works in Both Modes) ==========
    const handleToggleCollapse = useCallback(() => {
      const newState = !renderCollapsed;
      
      // Call callback in both modes
      onCollapseChange?.(newState);
      
      // In uncontrolled mode: update internal state
      if (!isControlled) {
        setInternalCollapsed(newState);
        
        // Persist if enabled
        if (persistState && typeof window !== 'undefined') {
          try {
            localStorage.setItem(storageKey, JSON.stringify(newState));
          } catch (e) {
            if (e instanceof DOMException && e.name === 'QuotaExceededError') {
              console.warn('[Sidebar] localStorage quota exceeded, state not persisted');
            } else {
              // General error: handle SecurityError, other exceptions
              console.warn('[Sidebar] Failed to persist state to localStorage');
            }
          }
        }
      }
      // In controlled mode: consumer handles state update via onCollapseChange
    }, [renderCollapsed, isControlled, onCollapseChange, persistState, storageKey]);

    // ========== MERGED CALLBACK REF (assigned during commit phase) ==========
    // This merged ref handles both forwarded ref and internal sidebarRef
    // Assigned during React's commit phase (not in useEffect), properly cleaned up on unmount
    const mergedRef = useCallback((element: HTMLElement | null) => {
      // Assign to internal ref
      sidebarRef.current = element;
      
      // Assign to forwarded ref
      if (ref) {
        if (typeof ref === 'function') {
          // Callback ref
          ref(element);
        } else {
          // Object ref
          ref.current = element;
        }
      }
    }, [ref]);

    return (
      <>
      {isMobile && !mobileOpen && (
        <button type="button" ref={mobileTriggerRef} className="nav-sidebar-mobile-trigger"
          aria-label="Open sidebar" aria-expanded={false} aria-controls={sidebarId} onClick={() => setMobileOpen(true)}>
          Open navigation
        </button>
      )}
      {isMobile && mobileOpen && overlay && (
        <button type="button" className="nav-sidebar-overlay nav-sidebar-overlay--visible"
          aria-hidden="true" tabIndex={-1} onClick={closeMobile} />
      )}
      <aside
        id={sidebarId}
        hidden={isMobile && !mobileOpen}
        ref={mergedRef}
        className={`nav-sidebar nav-sidebar--${position} nav-sidebar--${renderCollapsed && !isMobile ? 'collapsed' : 'expanded'} ${isMobile && mobileOpen ? 'nav-sidebar--mobile-open' : ''} nav-component ${className}`}
        style={{
          ...style,
          '--wx-nav-sidebar-width': typeof (renderCollapsed && !isMobile ? collapsedWidth : expandedWidth) === 'number'
            ? `${renderCollapsed && !isMobile ? collapsedWidth : expandedWidth}px`
            : (renderCollapsed && !isMobile ? collapsedWidth : expandedWidth),
        } as React.CSSProperties}
        aria-label="Sidebar navigation"
        role="complementary"
        data-color-scheme={colorScheme}
      >
        {/* Sidebar header with logo */}
        {(header || logo || collapsible || (isMobile && mobileOpen)) && (
        <div className="nav-sidebar__header">
          {header && (
            <div className="nav-sidebar__header-content">
              {header}
            </div>
          )}

          {logo && (
            <div className="nav-sidebar__logo">
              {logo}
            </div>
          )}

          {isMobile && mobileOpen ? (
            <button type="button" ref={mobileCloseRef} className="nav-sidebar__toggle"
              aria-label="Close sidebar" title="Close sidebar" onClick={closeMobile}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"
                fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          ) : collapsible && !isMobile && (
            <button
              className="nav-sidebar__toggle"
              onClick={handleToggleCollapse}
              aria-label={renderCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={renderCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!renderCollapsed}
              type="button"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"
                fill="none" stroke="currentColor" strokeWidth="1.75"
                strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <path d={position === 'right' ? 'M15 4v16' : 'M9 4v16'} />
                <path d={
                  position === 'right'
                    ? (renderCollapsed ? 'M10 9l-3 3 3 3' : 'M7 9l3 3-3 3')
                    : (renderCollapsed ? 'M14 9l3 3-3 3' : 'M17 9l-3 3 3 3')
                } />
              </svg>
            </button>
          )}
        </div>
        )}

        {showDivider && <div className="nav-sidebar__divider" />}

        {/* Menu */}
        <div className="nav-sidebar__content" data-nav-theme={colorScheme}>
          <Menu
            compactRail={renderCollapsed && !isMobile}
            items={items}
            {...menuProps}
            onItemClick={(item) => {
              menuProps.onItemClick?.(item);
              if (isMobile && mobileOpen) closeMobile();
            }}
            orientation="vertical"
            variant={variant}
            density={density}
            className="nav-sidebar__menu"
            ariaLabel="Sidebar navigation"
          />
        </div>

        {/* Footer */}
        {footer && (
          <>
            {showDivider && <div className="nav-sidebar__divider" />}
            <div className="nav-sidebar__footer">
              {footer}
            </div>
          </>
        )}
      </aside>
      </>
    );
  }
);

Sidebar.displayName = 'Sidebar';

export default Sidebar;
