/** Shared overlay focus and scroll management for feedback dialogs and drawers. */
let scrollLocks = 0;
let previousOverflow = "";
let previousPadding = "";

export function lockBodyScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  if (scrollLocks++ === 0) {
    const body = document.body;
    previousOverflow = body.style.overflow;
    previousPadding = body.style.paddingRight;
    const width = document.documentElement.clientWidth;
    const gap = width > 0 ? Math.max(0, window.innerWidth - width) : 0;
    if (gap) body.style.paddingRight = ((parseFloat(getComputedStyle(body).paddingRight) || 0) + gap) + "px";
    body.style.overflow = "hidden";
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--scrollLocks === 0) {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
    }
  };
}

export function tabStops(dialog: HTMLElement) {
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

type OverlayOptions = { onClose?: () => void; closeOnEscape?: boolean };
type ModalEntry = {
  dialog: HTMLElement;
  layer: HTMLElement | null;
  previousDepth: string;
  opener: HTMLElement | null;
  options: { current: OverlayOptions };
};

const stack: ModalEntry[] = [];

function updateLayers() {
  stack.forEach((entry, index) => {
    entry.layer?.style.setProperty("--wx-overlay-depth", String(index));
  });
}


function handleKeyDown(e: KeyboardEvent) {
  const top = stack[stack.length - 1];
  if (!top || e.defaultPrevented) return;
  const { dialog, options } = top;
  if (e.key === "Escape" && options.current.closeOnEscape && options.current.onClose) {
    e.preventDefault();
    options.current.onClose();
  }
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

export function registerOverlay(dialog: HTMLElement, options: ModalEntry["options"], lockScroll = true) {
  const unlock = lockScroll ? lockBodyScroll() : () => {};
  if (stack.length === 0) {
    document.addEventListener("keydown", handleKeyDown);
  }

  // Nested children can mount before their parent in the same React commit.
  const child = stack.findIndex(entry => dialog.contains(entry.dialog));
  const layer = dialog.parentElement;
  const entry: ModalEntry = {
    dialog, layer, previousDepth: layer?.style.getPropertyValue("--wx-overlay-depth") || "",
    options, opener: document.activeElement as HTMLElement | null,
  };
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
  updateLayers();

  return () => {
    unlock();
    const index = stack.indexOf(entry);
    if (index < 0) return;
    stack.splice(index, 1);
    if (entry.previousDepth) entry.layer?.style.setProperty("--wx-overlay-depth", entry.previousDepth);
    else entry.layer?.style.removeProperty("--wx-overlay-depth");
    updateLayers();
    dialog.removeAttribute("aria-modal");
    if (index < stack.length) {
      // A lower dialog disappeared. Pass its return target to the one above.
      stack[index].opener = entry.opener;
      return;
    }

    const previous = stack[stack.length - 1]?.dialog;
    if (!previous) {
      document.removeEventListener("keydown", handleKeyDown);
      entry.opener?.focus();
    } else {
      previous.setAttribute("aria-modal", "true");
      if (previous.contains(entry.opener)) entry.opener?.focus();
      if (!previous.contains(document.activeElement)) (tabStops(previous)[0] ?? previous).focus();
    }
  };
}
