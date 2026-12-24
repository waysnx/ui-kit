import React, { useEffect, useId, useRef } from "react";
import { useTranslation } from "@waysnx/ui-i18n";
import "./Modal.css";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string | React.ReactNode;
  /** Name for a dialog without a visible title. Defaults to "Dialog". */
  ariaLabel?: string;
  /** Space-separated IDs of labels. Takes precedence over title and ariaLabel. */
  ariaLabelledBy?: string;
  size?: "sm" | "md" | "lg" | "fullscreen";
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
  children: React.ReactNode;
  className?: string;
  role?: string;
  testId?: string;
}

function tabStops(dialog: HTMLElement) {
  return Array.from(dialog.querySelectorAll<HTMLElement>(
    'button, input, select, textarea, a[href], [tabindex], [contenteditable="true"]'
  )).filter(el => {
    if (el.tabIndex < 0 || el.matches(':disabled, input[type="hidden"]') ||
        el.closest('[hidden], [inert]')) return false;
    for (let node: HTMLElement | null = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      if (node === dialog) break;
    }
    return true;
  });
}

export function Modal({
  open,
  onClose,
  title,
  ariaLabel,
  ariaLabelledBy,
  size = "md",
  footer,
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  children,
  className = "",
  role = "dialog",
  testId,
}: ModalProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const dialog = ref.current;
      if (!dialog || e.defaultPrevented) return;
      if (e.key === "Escape" && closeOnEscape) onClose();
      if (e.key !== "Tab") return;

      const stops = tabStops(dialog);
      const first = stops[0] ?? dialog;
      const last = stops[stops.length - 1] ?? dialog;
      const active = document.activeElement;
      if (!dialog.contains(active) || active === dialog || active === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, closeOnEscape]);

  // Changing an inline onClose callback must not restore focus during edits.
  useEffect(() => {
    if (!open) return;
    const previousActiveElement = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dialog = ref.current;
    if (dialog && !dialog.contains(document.activeElement)) {
      (tabStops(dialog)[0] ?? dialog).focus();
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      previousActiveElement?.focus();
    };
  }, [open]);

  if (!open) return null;

  const hasTitle = typeof title === "string" ? !!title.trim() : typeof title === "number" || !!title;
  const titleId = hasTitle ? `modal-title-${id}` : undefined;
  const descriptionId = `modal-description-${id}`;
  const labelledBy = ariaLabelledBy?.trim() || titleId;

  return (
    <div
      className="wx-modal-backdrop"
      onClick={closeOnBackdrop ? onClose : undefined}
      role="presentation"
    >
      <div
        className={`wx-modal wx-modal-${size} ${className}`}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : ariaLabel?.trim() || "Dialog"}
        aria-describedby={descriptionId}
        tabIndex={-1}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
        data-testid={testId}
      >
        {(hasTitle || showCloseButton) && (
          <div className="wx-modal-header">
            {hasTitle && <div className="wx-modal-title" id={titleId}>{title}</div>}
            {showCloseButton && (
              <button
                className="wx-modal-close"
                onClick={onClose}
                aria-label={t('modal.close')}
              >
                ✕
              </button>
            )}
          </div>
        )}
        <div className="wx-modal-content" id={descriptionId}>{children}</div>
        {footer && <div className="wx-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
