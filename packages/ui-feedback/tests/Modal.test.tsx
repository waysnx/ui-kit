import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Modal } from '../src/components/Modal';

afterEach(() => {
  cleanup();
  document.body.style.overflow = '';
});

it('wraps focus, preserves edits across rerenders and restores each opener', async () => {
  const user = userEvent.setup();
  const close = vi.fn();
  const view = (open: boolean) => (
    <>
      <button>Open</button><button>Other</button>
      <Modal open={open} title="Edit" onClose={() => close()} showCloseButton={false}>
        <button disabled>Disabled</button><input /><button>Save</button><button hidden>Hidden</button>
      </Modal>
    </>
  );
  const { rerender } = render(view(false));
  document.body.style.overflow = 'scroll';
  for (const name of ['Open', 'Other']) {
    const trigger = screen.getByText(name);
    trigger.focus();
    rerender(view(true));
    const input = screen.getByRole('textbox');
    expect(document.activeElement).toBe(input);
    expect(document.body.style.overflow).toBe('hidden');
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByText('Save'));
    rerender(view(true));
    expect(document.activeElement).toBe(screen.getByText('Save'));
    await user.tab();
    expect(document.activeElement).toBe(input);
    await user.keyboard('{Escape}');
    expect(close).toHaveBeenCalledTimes(1);
    close.mockClear();
    rerender(view(false));
    expect(document.activeElement).toBe(trigger);
    expect(document.body.style.overflow).toBe('scroll');
  }
});

it('keeps focus on a dialog without controls and respects dismissal settings', async () => {
  const user = userEvent.setup();
  const close = vi.fn();
  const view = (enabled: boolean) => (
    <Modal open title="Notice" showCloseButton={false} onClose={close}
      closeOnEscape={enabled} closeOnBackdrop={enabled}>Message</Modal>
  );
  const { rerender, unmount } = render(view(false));
  const dialog = screen.getByRole('dialog', { name: 'Notice' });
  expect(document.activeElement).toBe(dialog);
  await user.tab();
  expect(document.activeElement).toBe(dialog);
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(dialog);
  await user.keyboard('{Escape}');
  fireEvent.click(dialog.parentElement!);
  expect(close).not.toHaveBeenCalled();
  rerender(view(true));
  fireEvent.click(dialog);
  expect(close).not.toHaveBeenCalled();
  fireEvent.click(dialog.parentElement!);
  expect(close).toHaveBeenCalledTimes(1);
  unmount();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(close).toHaveBeenCalledTimes(1);
  expect(document.body.style.overflow).toBe('');
});
