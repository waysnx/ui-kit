/**
 * @file components/Drawer/Drawer.tsx
 * Drawer component for slide-out side panels
 */

import React, { useCallback, useRef, useEffect, useImperativeHandle, forwardRef, ReactNode, useId } from 'react';
import './Drawer.navigation.css';
import { lockBodyScroll, registerOverlay } from '../../internal/overlayManager';

/**
 * Drawer component props
 */
export interface ConfiguredDrawerProps {
  /**
   * Whether drawer is open
   */
  isOpen: boolean;

  /**
   * Callback when drawer is requested to close
   */
  onClose?: () => void;

  /**
   * Drawer content
   */
  children?: ReactNode;

  /**
   * Position of drawer
   */
  position?: 'left' | 'right' | 'top' | 'bottom';

  /**
   * Width of drawer (for left/right)
   */
  width?: string | number;

  /**
   * Height of drawer (for top/bottom)
   */
  height?: string | number;

  /**
   * Show backdrop overlay
   */
  showBackdrop?: boolean;

  /**
   * Close on backdrop click
   */
  closeOnBackdropClick?: boolean;

  /**
   * Close on Escape key press
   */
  closeOnEscape?: boolean;

  /**
   * Animation duration in ms
   */
  animationDuration?: number;

  /**
   * Additional CSS class
   */
  className?: string;

  /**
   * Additional styles
   */
  style?: React.CSSProperties;

  /**
   * Drawer title
   */
  title?: ReactNode;
  appearance?: "navigation" | "feedback";
  testId?: string;

  /**
   * Show close button
   */
  showCloseButton?: boolean;

  /**
   * Backdrop opacity (0-1)
   */
  backdropOpacity?: number;

  /**
   * Lock body scroll when drawer is open
   */
  lockScroll?: boolean;

  /**
   * Z-index for drawer
   */
  zIndex?: number;

  /**
   * Allow drawer resizing
   */
  resizable?: boolean;

  /**
   * Drawer header content
   */
  header?: ReactNode;

  /**
   * Drawer footer content
   */
  footer?: ReactNode;

  /**
   * Accessible label for drawer
   */
  ariaLabel?: string;

  /**
   * Drawer description for a11y
   */
  ariaDescription?: string;
}

/**
 * Drawer Component
 *
 * Slide-out panel with support for multiple positions, animations,
 * backdrop overlay, and keyboard/click-outside interactions.
 *
 * @example
 * ```tsx
 * <Drawer
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   position="left"
 *   width={300}
 * >
 *   Drawer content
 * </Drawer>
 * ```
 */
export const ConfiguredDrawer = forwardRef<HTMLDivElement, ConfiguredDrawerProps>(
  (
    {
      isOpen,
      appearance = "navigation",
      testId,
      onClose,
      children,
      position = 'left',
      width = 300,
      height = 300,
      showBackdrop = true,
      closeOnBackdropClick = true,
      closeOnEscape = true,
      animationDuration = 300,
      className = '',
      style,
      title,
      showCloseButton = true,
      backdropOpacity = 0.5,
      lockScroll = true,
      zIndex,
      resizable = false,
      header,
      footer,
      ariaLabel,
      ariaDescription,
    },
    ref
  ) => {
    const titleId = useId();
    const drawerRef = useRef<HTMLDivElement>(null);
    const options = useRef({ onClose, closeOnEscape });
    options.current = { onClose, closeOnEscape };
    useImperativeHandle(ref, () => drawerRef.current!, [isOpen]);

    useEffect(() => {
      if (isOpen && lockScroll) return lockBodyScroll();
    }, [isOpen, lockScroll]);

    useEffect(() => {
      if (isOpen && drawerRef.current) return registerOverlay(drawerRef.current, options, false);
    }, [isOpen]);

    // Handle backdrop click
    const handleBackdropClick = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (closeOnBackdropClick && e.target === e.currentTarget) {
          onClose?.();
        }
      },
      [closeOnBackdropClick, onClose]
    );

    if (!isOpen) {
      return null;
    }

    const drawerWidth = typeof width === 'number' ? `${width}px` : width;
    const drawerHeight = typeof height === 'number' ? `${height}px` : height;

    const isHorizontal = position === 'left' || position === 'right';

    return (
      <div
        className={appearance === "feedback" ? "wx-drawer-backdrop" : "nav-drawer-overlay nav-drawer-overlay--open"}
        style={{
          zIndex: zIndex === undefined ? undefined : `calc(${zIndex} + var(--wx-overlay-depth, 0) * 2)`,
          opacity: 1,
        }}
        onClick={handleBackdropClick}
        role={showBackdrop ? 'presentation' : undefined}
      >
        {showBackdrop && appearance === "navigation" && (
          <div
            className="nav-drawer-backdrop"
            style={{
              backgroundColor: `rgba(0, 0, 0, ${backdropOpacity})`,
            }}
          />
        )}

        <div
          ref={drawerRef}
          className={appearance === "feedback" ? "wx-drawer wx-drawer-" + position + " " + className : "nav-drawer nav-drawer--" + position + " " + (resizable ? "nav-drawer--resizable " : "") + "nav-component " + className}
          style={{
            ...style,
            width: isHorizontal ? drawerWidth : undefined,
            height: !isHorizontal ? drawerHeight : undefined,
            zIndex: 1,
            transition: `all ${animationDuration}ms ease-in-out`,
            opacity: isOpen ? 1 : 0,
            visibility: isOpen ? 'visible' : 'hidden',
          }}
          data-testid={testId}
          role="dialog"
          tabIndex={-1}
          aria-labelledby={title && !header ? titleId : undefined}
          aria-label={ariaLabel || (!title || header ? "Drawer" : undefined)}
          aria-description={ariaDescription}
        >
          {/* Header */}
          {(title || header || showCloseButton) && (
            <div className={appearance === "feedback" ? "wx-drawer-header" : "nav-drawer__header"}>
              {header ? (
                header
              ) : (
                <div className="nav-drawer__header-content">
                  {title && <h2 id={titleId} className={appearance === "feedback" ? "wx-drawer-title" : "nav-drawer__title"}>{title}</h2>}
                  {showCloseButton && (
                    <button
                      className={appearance === "feedback" ? "wx-drawer-close" : "nav-drawer__close-btn"}
                      onClick={onClose}
                      aria-label="Close drawer"
                      title="Close"
                    >
                      ✕
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Content */}
          <div className={appearance === "feedback" ? "wx-drawer-content" : "nav-drawer__content"}>{children}</div>

          {/* Footer */}
          {footer && <div className={appearance === "feedback" ? "wx-drawer-footer" : "nav-drawer__footer"}>{footer}</div>}
        </div>
      </div>
    );
  }
);

ConfiguredDrawer.displayName = 'Drawer';

export default ConfiguredDrawer;
