import React, { useEffect, useId, useRef } from "react";
import { useTranslation } from "@waysnx/ui-i18n";
import "./Modal.css";
import { registerOverlay } from "../../internal/overlayManager";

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

  const options = useRef({ closeOnEscape, onClose });
  useEffect(() => {
    options.current = { closeOnEscape, onClose };
  }, [closeOnEscape, onClose]);

  // Updating a callback must never reorder the stack or reset focus.
  useEffect(() => {
    if (open && ref.current) return registerOverlay(ref.current, options);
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
