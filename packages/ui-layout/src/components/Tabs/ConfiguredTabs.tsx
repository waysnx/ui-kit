/**
 * @file components/Tabs/Tabs.tsx
 * Tabs component for tabbed navigation
 */

import React, { useState, useCallback, useRef, useEffect, forwardRef, ReactNode, useId } from 'react';
import { useTranslation } from '@waysnx/ui-i18n';
import './ConfiguredTabs.css';

/**
 * Tab configuration
 */
export interface ConfiguredTabConfig {
  /**
   * Unique tab identifier
   */
  id: string;

  /**
   * Tab label/title
   */
  label: string;

  /**
   * Tab content (can be lazy-loaded)
   */
  content?: ReactNode;

  /**
   * Icon for tab
   */
  icon?: string;

  /**
   * Badge on tab
   */
  badge?: string;

  /**
   * Whether tab is disabled
   */
  disabled?: boolean;

  /**
   * Lazy load content function
   */
  lazyContent?: () => Promise<ReactNode>;

  /**
   * Additional CSS class
   */
  className?: string;
}

/**
 * Tabs component props
 */
export interface ConfiguredTabsProps {
  /**
   * Tab items
   */
  tabs: ConfiguredTabConfig[];

  /**
   * Currently active tab ID
   */
  activeTabId?: string;

  /**
   * Callback when tab is changed
   */
  onTabChange?: (tabId: string) => void;

  /**
   * Component density
   */
  density?: 'compact' | 'normal' | 'spacious';

  /**
   * Tab position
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
   * Show tab icons
   */
  showIcons?: boolean;

  /**
   * Show tab badges
   */
  showBadges?: boolean;

  /**
   * Keyboard navigation enabled
   */
  keyboardNav?: boolean;

  /**
   * Accessible label for tabs
   */
  ariaLabel?: string;

  /**
   * Tab orientation
   */
  orientation?: 'horizontal' | 'vertical';

  /**
   * Scroll tabs when overflow
   */
  scrollable?: boolean;

  /**
   * Show tab close buttons
   */
  closable?: boolean;

  /**
   * Callback when tab is closed
   */
  onTabClose?: (tabId: string) => void;

  /**
   * Enable lazy loading
   */
  lazyLoad?: boolean;
}

/**
 * Tabs Component
 *
 * Tabbed interface with support for keyboard navigation, lazy loading,
 * icons, badges, and customizable styling.
 *
 * @example
 * ```tsx
 * <Tabs
 *   tabs={tabItems}
 *   activeTabId="tab1"
 *   onTabChange={setActiveTab}
 *   keyboardNav={true}
 * />
 * ```
 */
export const ConfiguredTabs = forwardRef<HTMLDivElement, ConfiguredTabsProps>(
  (
    {
      tabs,
      activeTabId,
      onTabChange,
      density = 'normal',
      variant = 'default',
      className = '',
      style,
      showIcons = true,
      showBadges = true,
      keyboardNav = true,
      ariaLabel,
      orientation = 'horizontal',
      scrollable = true,
      closable = false,
      onTabClose,
      lazyLoad = false,
    },
    ref
  ) => {
    const { t } = useTranslation();
    const id = useId();
    const [activeId, setActiveId] = useState<string>(activeTabId || tabs[0]?.id || '');
    const [focusedTabId, setFocusedTabId] = useState<string>();
    const [loadedContent, setLoadedContent] = useState<Map<string, ReactNode>>(new Map());
    const [loading, setLoading] = useState<Set<string>>(new Set());
    const [failed, setFailed] = useState<Set<string>>(new Set());
    const loadedIds = useRef(new Set<string>());
    const pendingIds = useRef(new Set<string>());
    const failedIds = useRef(new Set<string>());
    const tabsRef = useRef<HTMLDivElement>(null);
    const tabListRef = useRef<HTMLDivElement>(null);

    // Update active tab when prop changes
    useEffect(() => {
      if (activeTabId && activeTabId !== activeId) {
        setActiveId(activeTabId);
      }
    }, [activeTabId]);

    // Load tab content on demand
    const loadTabContent = useCallback(
      async (tabId: string) => {
        const tab = tabs.find((t) => t.id === tabId);
        if (!tab || !tab.lazyContent) return;

        if (loadedIds.current.has(tabId) || pendingIds.current.has(tabId)) return;

        pendingIds.current.add(tabId);
        failedIds.current.delete(tabId);
        setFailed(prev => { const next = new Set(prev); next.delete(tabId); return next; });
        setLoading((prev) => new Set([...prev, tabId]));
        try {
          const content = await tab.lazyContent();
          loadedIds.current.add(tabId);
          setLoadedContent((prev) => new Map([...prev, [tabId, content]]));
        } catch {
          failedIds.current.add(tabId);
          setFailed(prev => new Set([...prev, tabId]));
        } finally {
          pendingIds.current.delete(tabId);
          setLoading((prev) => {
            const next = new Set(prev);
            next.delete(tabId);
            return next;
          });
        }
      },
      [tabs]
    );

    useEffect(() => {
      if (lazyLoad && activeId && !failedIds.current.has(activeId)) loadTabContent(activeId);
    }, [activeId, lazyLoad, loadTabContent]);

    // Handle tab change
    const handleTabChange = useCallback(
      (tabId: string) => {
        const tab = tabs.find((t) => t.id === tabId);
        if (tab?.disabled) return;

        setActiveId(tabId);
        onTabChange?.(tabId);

      },
      [tabs, onTabChange]
    );

    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!keyboardNav) return;
      const enabled = tabs.filter(tab => !tab.disabled);
      if (!enabled.length) return;
      const current = (e.target as HTMLElement).closest('[data-tab-id]')?.getAttribute('data-tab-id');
      if (!current) return;
      const index = enabled.findIndex(tab => tab.id === current);
      let next: number;
      switch (e.key) {
        case 'ArrowRight': case 'ArrowDown': next = (index + 1) % enabled.length; break;
        case 'ArrowLeft': case 'ArrowUp': next = (index - 1 + enabled.length) % enabled.length; break;
        case 'Home': next = 0; break;
        case 'End': next = enabled.length - 1; break;
        default: return;
      }
      e.preventDefault();
      const tab = enabled[next];
      setFocusedTabId(tab.id);
      handleTabChange(tab.id);
      Array.from(tabListRef.current?.querySelectorAll<HTMLButtonElement>('[data-tab-id]') ?? [])
        .find(button => button.dataset.tabId === tab.id)?.focus();
    }, [tabs, keyboardNav, handleTabChange]);

    const activeTab = tabs.find((t) => t.id === activeId);

    return (
      <div
        ref={ref || tabsRef}
        className={`nav-tabs nav-tabs--${orientation} nav-tabs--${density} nav-tabs--${variant} ${scrollable ? 'nav-tabs--scrollable' : ''} nav-component ${className}`}
        style={style}
      >
        {/* Tab list */}
        <div
          ref={tabListRef}
          className="nav-tabs__list"
          role="tablist"
          aria-label={ariaLabel || 'Tabs'}
          onKeyDown={handleKeyDown}
        >
          {tabs.map((tab) => (
            <React.Fragment key={tab.id}>
            <button
              className={`nav-tabs__tab ${tab.id === activeId ? 'nav-tabs__tab--active' : ''} ${focusedTabId === tab.id ? 'nav-tabs__tab--focused' : ''} ${tab.disabled ? 'nav-tabs__tab--disabled' : ''} ${tab.className || ''}`}
              id={id + "-tab-" + tab.id}
              data-tab-id={tab.id}
              role="tab"
              aria-selected={tab.id === activeId}
              aria-disabled={tab.disabled}
              aria-controls={id + "-panel-" + tab.id}
              disabled={tab.disabled}
              onClick={() => {
                setFocusedTabId(tab.id);
                handleTabChange(tab.id);
              }}
              onFocus={() => setFocusedTabId(tab.id)}
            >
              {showIcons && tab.icon && <span className="nav-tabs__tab-icon">{tab.icon}</span>}
              <span className="nav-tabs__tab-label">{tab.label}</span>
              {showBadges && tab.badge && (
                <span className="nav-tabs__tab-badge">{tab.badge}</span>
              )}
            </button>
          {closable && (
                <button
                  type="button"
                  className="nav-tabs__tab-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTabClose?.(tab.id);
                  }}
                  aria-label={`Close ${tab.label}`}
                  tabIndex={-1}
                >
                  ✕
                </button>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Tab content */}
        {activeTab && (
          <div
            className="nav-tabs__content"
            role="tabpanel"
            id={id + "-panel-" + activeTab.id}
            aria-labelledby={id + "-tab-" + activeTab.id}
          >
            {lazyLoad && activeTab.lazyContent ? (
              loading.has(activeTab.id) ? (
                <div className="nav-tabs__loading">{t('general.loading')}</div>
              ) : failed.has(activeTab.id) ? (
                <div role="alert">
                  Could not load this tab.{' '}
                  <button type="button" onClick={() => loadTabContent(activeTab.id)}>Retry</button>
                </div>
              ) : (
                loadedContent.has(activeTab.id) ? loadedContent.get(activeTab.id) : activeTab.content ?? null
              )
            ) : (
              activeTab.content
            )}
          </div>
        )}
      </div>
    );
  }
);

ConfiguredTabs.displayName = 'Tabs';

export default ConfiguredTabs;
