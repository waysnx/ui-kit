import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from '@waysnx/ui-i18n';
import './Alert.css';

export type AlertSeverity = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  /**
   * Semantic severity level. Takes precedence over `type` prop.
   * @default 'info'
   */
  severity?: AlertSeverity;
  
  /**
   * Backward compatibility alias for `severity`.
   * Use `severity` for new code.
   * @default 'info'
   */
  type?: AlertSeverity;
  
  /**
   * Alert message content.
   * If both `message` and `children` are provided, `children` takes precedence.
   */
  message?: React.ReactNode;
  
  /**
   * Alert content.
   * If both `children` and `message` are provided, `children` takes precedence.
   */
  children?: React.ReactNode;
  
  /**
   * Whether to show the close button.
   * @default true
   */
  closable?: boolean;
  
  /**
   * Auto-dismiss duration in milliseconds.
   * 0 = no auto-dismiss
   * Negative = treated as 0
   * @default 0
   */
  duration?: number;
  
  /**
   * Callback fired when the alert is dismissed (manually or automatically).
   * Never fired on unmount.
   */
  onClose?: () => void;
  
  /**
   * Additional CSS classes.
   */
  className?: string;
  
  /**
   * Test ID for the alert element.
   */
  testId?: string;
}

export function Alert({
  severity,
  type,
  message,
  children,
  closable = true,
  duration = 0,
  onClose,
  className = '',
  testId,
}: AlertProps) {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCloseRef = useRef(onClose);
  const dismissedRef = useRef(false);

  // Update ref when onClose changes (don't trigger effects)
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Determine resolved severity (severity takes precedence over type)
  const resolvedSeverity: AlertSeverity = severity ?? type ?? 'info';

  // Resolve content (children takes precedence over message)
  const content = children ?? message;

  // Shared dismissal handler - prevents duplicate calls via ref guard
  const handleDismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;

    // Clear timer if running
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // Set state to trigger removal
    setDismissed(true);

    // Fire callback
    onCloseRef.current?.();
  }, []);

  // Handle auto-dismiss timer
  useEffect(() => {
    // Don't set timer if dismissed
    if (dismissed) return;

    // Only set timer for positive durations
    const finalDuration = Math.max(0, duration);
    if (finalDuration > 0 && isFinite(finalDuration)) {
      timerRef.current = setTimeout(() => {
        handleDismiss();
      }, finalDuration);

      return () => {
        if (timerRef.current !== null) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      };
    }
  }, [duration, dismissed, handleDismiss]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  if (dismissed) {
    return null;
  }

  // Determine role and aria-live based on severity
  const role = resolvedSeverity === 'warning' || resolvedSeverity === 'error' ? 'alert' : 'status';
  const ariaLive = resolvedSeverity === 'warning' || resolvedSeverity === 'error' ? 'assertive' : 'polite';

  return (
    <div
      className={`wx-alert wx-alert-${resolvedSeverity} ${className}`}
      role={role}
      aria-live={ariaLive}
      aria-atomic="true"
      data-testid={testId}
    >
      <span className="wx-alert-icon" aria-hidden="true">
        {getIcon(resolvedSeverity)}
      </span>
      <div className="wx-alert-content">
        {content}
      </div>
      {closable && (
        <button
          className="wx-alert-close"
          type="button"
          onClick={handleDismiss}
          aria-label={t('alert.close')}
        >
          {'\u2715'}
        </button>
      )}
    </div>
  );
}

function getIcon(severity: AlertSeverity): string {
  switch (severity) {
    case 'success':
      return '\u2713';
    case 'error':
      return '\u2715';
    case 'warning':
      return '\u26A0';
    case 'info':
    default:
      return '\u2139';
  }
}
