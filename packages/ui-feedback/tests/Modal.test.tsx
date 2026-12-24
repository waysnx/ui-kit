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

it('prioritizes external labels, then visible titles, then ariaLabel and a fallback', () => {
  const view = (title?: string, ariaLabel?: string, ariaLabelledBy?: string) => (
    <>
      <h2 id="external-title">External name</h2>
      <Modal open onClose={() => {}} title={title} ariaLabel={ariaLabel} ariaLabelledBy={ariaLabelledBy}>
        Profile details
      </Modal>
    </>
  );
  const { rerender } = render(view('Edit profile', 'Editor', 'external-title'));
  const dialog = screen.getByRole('dialog', { name: 'External name', description: 'Profile details' });
  expect(dialog.getAttribute('aria-labelledby')).toBe('external-title');
  expect(dialog.getAttribute('aria-modal')).toBe('true');
  expect(screen.getByText('Edit profile')).toBeTruthy();

  rerender(view('Edit profile', 'Editor'));
  expect(screen.getByRole('dialog', { name: 'Edit profile' })).toBe(dialog);
  rerender(view(undefined, 'Editor'));
  expect(screen.getByRole('dialog', { name: 'Editor', description: 'Profile details' })).toBe(dialog);
  expect(dialog.hasAttribute('aria-labelledby')).toBe(false);
  rerender(view('  ', '  ', '  '));
  expect(screen.getByRole('dialog', { name: 'Dialog' })).toBe(dialog);
  rerender(view());
  expect(screen.getByRole('dialog', { name: 'Dialog' })).toBe(dialog);
});

it('keeps title and description IDs unique, local and stable across rerenders', () => {
  const view = (suffix: string) => (
    <>
      {['First', 'Second'].map(name => (
        <Modal key={name} open onClose={() => {}} title={name + suffix}>
          {name} body
        </Modal>
      ))}
    </>
  );
  const { rerender } = render(view(''));
  const references = (suffix: string) => ['First', 'Second'].flatMap(name => {
    const dialog = screen.getByRole('dialog', { name: name + suffix, description: name + ' body' });
    return ['aria-labelledby', 'aria-describedby'].map(attribute => {
      const id = dialog.getAttribute(attribute)!;
      expect(id).toBeTruthy();
      expect(dialog.contains(document.getElementById(id))).toBe(true);
      return id;
    });
  });
  const ids = references('');
  expect(new Set(ids).size).toBe(4);
  rerender(view(' updated'));
  expect(references(' updated')).toEqual(ids);
});
