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

type ModalEntry = {
  dialog: HTMLElement;
  opener: HTMLElement | null;
  options: React.RefObject<Pick<ModalProps, "onClose" | "closeOnEscape">>;
};

const stack: ModalEntry[] = [];
let previousOverflow = "";

function handleKeyDown(e: KeyboardEvent) {
  const top = stack[stack.length - 1];
  if (!top || e.defaultPrevented) return;
  const { dialog, options } = top;
  if (e.key === "Escape" && options.current?.closeOnEscape) options.current.onClose();
  if (e.key !== "Tab") return;

  const stops = tabStops(dialog);
  const first = stops[0] ?? dialog;
  const last = stops[stops.length - 1] ?? dialog;
  const active = document.activeElement;
  if (!dialog.contains(active) || active === dialog || active === (e.shiftKey ? first : last)) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  }
}

function registerModal(dialog: HTMLElement, options: ModalEntry["options"]) {
  if (stack.length === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
  }

  // Nested children can mount before their parent in the same React commit.
  const child = stack.findIndex(entry => dialog.contains(entry.dialog));
  const entry: ModalEntry = { dialog, options, opener: document.activeElement as HTMLElement | null };
  if (child >= 0) {
    entry.opener = stack[child].opener;
    stack.splice(child, 0, entry);
  } else {
    // Only the stack top owns aria-modal. A lower dialog may contain the active one.
    stack[stack.length - 1]?.dialog.removeAttribute("aria-modal");
    stack.push(entry);
    dialog.setAttribute("aria-modal", "true");
    if (!dialog.contains(document.activeElement)) (tabStops(dialog)[0] ?? dialog).focus();
  }

  return () => {
    const index = stack.indexOf(entry);
    if (index < 0) return;
    stack.splice(index, 1);
    dialog.removeAttribute("aria-modal");
    if (index < stack.length) {
      // A lower dialog disappeared. Pass its return target to the one above.
      stack[index].opener = entry.opener;
      return;
    }

    const previous = stack[stack.length - 1]?.dialog;
    if (!previous) {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      entry.opener?.focus();
    } else {
      previous.setAttribute("aria-modal", "true");
      if (previous.contains(entry.opener)) entry.opener?.focus();
      if (!previous.contains(document.activeElement)) (tabStops(previous)[0] ?? previous).focus();
    }
  };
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
    if (open && ref.current) return registerModal(ref.current, options);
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
