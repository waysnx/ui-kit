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

it('cycles focus only in the top dialog in both directions', async () => {
  const user = userEvent.setup();
  render(
    <>
      <Modal open title="Lower" onClose={vi.fn()}><button>Lower action</button></Modal>
      <Modal open title="Upper" showCloseButton={false} onClose={vi.fn()}>
        <button>First</button><button>Last</button>
      </Modal>
    </>
  );
  const first = screen.getByText('First');
  const last = screen.getByText('Last');
  expect(document.activeElement).toBe(first);
  for (const target of [last, first, last, first]) {
    await user.tab();
    expect(document.activeElement).toBe(target);
  }
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(last);
});

it('reserves Escape for the top dialog and restores focus and scrolling in order', async () => {
  const user = userEvent.setup();
  const lower = vi.fn();
  const upper = vi.fn();
  const view = (depth: number, allowEscape = true) => (
    <React.StrictMode>
      <button>Opener</button>
      <Modal open={depth > 0} title="Lower" showCloseButton={false} onClose={lower}>
        <button>Back</button><button>Continue</button>
      </Modal>
      <Modal open={depth > 1} title="Upper" onClose={upper} closeOnEscape={allowEscape}>
        Confirm
      </Modal>
    </React.StrictMode>
  );
  document.body.style.overflow = 'scroll';
  const { rerender } = render(view(0));
  const opener = screen.getByText('Opener');
  opener.focus();
  rerender(view(1));
  await user.tab();
  const trigger = screen.getByText('Continue');
  expect(document.activeElement).toBe(trigger);
  rerender(view(2, false));
  await user.keyboard('{Escape}');
  expect(lower).not.toHaveBeenCalled();
  expect(upper).not.toHaveBeenCalled();
  rerender(view(2));
  await user.keyboard('{Escape}');
  expect(upper).toHaveBeenCalledTimes(1);
  expect(lower).not.toHaveBeenCalled();
  rerender(view(1));
  expect(document.activeElement).toBe(trigger);
  expect(document.body.style.overflow).toBe('hidden');
  await user.tab();
  expect(document.activeElement).toBe(screen.getByText('Back'));
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(trigger);
  await user.keyboard('{Escape}');
  expect(lower).toHaveBeenCalledTimes(1);
  rerender(view(0));
  expect(document.activeElement).toBe(opener);
  expect(document.body.style.overflow).toBe('scroll');
  await user.keyboard('{Escape}');
  expect(lower).toHaveBeenCalledTimes(1);
  expect(upper).toHaveBeenCalledTimes(1);
});

it('keeps the top dialog active when a lower dialog unmounts first', () => {
  const view = (lower: boolean, upper: boolean) => (
    <>
      <button>Launch</button>
      {lower && <Modal open onClose={vi.fn()} title="Lower">Lower content</Modal>}
      {upper && <Modal open onClose={vi.fn()} title="Upper">Upper content</Modal>}
    </>
  );
  const { rerender } = render(view(false, false));
  const launcher = screen.getByText('Launch');
  launcher.focus();
  rerender(view(true, true));
  const active = document.activeElement;
  rerender(view(false, true));
  expect(document.activeElement).toBe(active);
  expect(document.body.style.overflow).toBe('hidden');
  rerender(view(false, false));
  expect(document.activeElement).toBe(launcher);
  expect(document.body.style.overflow).toBe('');
});

it('handles child-first mounting and removes the shared listener under Strict Mode', () => {
  const add = vi.spyOn(document, 'addEventListener');
  const remove = vi.spyOn(document, 'removeEventListener');
  const outer = vi.fn();
  const inner = vi.fn();
  try {
    const { unmount } = render(
      <React.StrictMode>
        <Modal open title="Parent" onClose={outer}>
          <Modal open title="Child" onClose={inner} showCloseButton={false}>
            <button>Child action</button>
          </Modal>
        </Modal>
      </React.StrictMode>
    );
    expect(document.activeElement).toBe(screen.getByText('Child action'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
    const listeners = () => add.mock.calls.filter(([type]) => type === 'keydown').length
      - remove.mock.calls.filter(([type]) => type === 'keydown').length;
    expect(listeners()).toBe(1);
    unmount();
    expect(listeners()).toBe(0);
    expect(document.body.style.overflow).toBe('');
  } finally {
    add.mockRestore();
    remove.mockRestore();
  }
});

function expectActiveModal(name: string) {
  const dialog = screen.getByRole('dialog', { name });
  const active = document.querySelectorAll('[aria-modal="true"]');
  expect(active).toHaveLength(1);
  expect(active[0]).toBe(dialog);
  expect(dialog.closest('[aria-hidden="true"], [inert]')).toBeNull();
}

it('updates overlay depth when dialogs open and close out of order', () => {
  const view = (first: boolean, second: boolean) => <>
    {first && <Modal open title="First layer" onClose={vi.fn()}>First</Modal>}
    {second && <Modal open title="Second layer" onClose={vi.fn()}>Second</Modal>}
  </>;
  const { rerender } = render(view(true, false));
  const firstLayer = screen.getByRole('dialog', { name: 'First layer' }).parentElement!;
  expect(firstLayer.style.getPropertyValue('--wx-overlay-depth')).toBe('0');
  rerender(view(true, true));
  const secondLayer = screen.getByRole('dialog', { name: 'Second layer' }).parentElement!;
  expect(secondLayer.style.getPropertyValue('--wx-overlay-depth')).toBe('1');
  rerender(view(false, true));
  expect(firstLayer.style.getPropertyValue('--wx-overlay-depth')).toBe('');
  expect(secondLayer.style.getPropertyValue('--wx-overlay-depth')).toBe('0');
});

it('moves aria-modal between siblings on open, close and unmount', () => {
  const view = (lower: boolean, upper: boolean) => (
    <>
      {lower && <Modal open title="Lower" onClose={vi.fn()}>Details</Modal>}
      <Modal open={upper} title="Upper" onClose={vi.fn()}>Confirm</Modal>
    </>
  );
  const { rerender, unmount } = render(view(true, false));
  expectActiveModal('Lower');
  rerender(view(true, true));
  expect(screen.getAllByRole('dialog')).toHaveLength(2);
  expectActiveModal('Upper');
  rerender(view(true, false));
  expectActiveModal('Lower');
  rerender(view(true, true));
  rerender(view(false, true));
  expectActiveModal('Upper');
  unmount();
  expect(document.querySelector('[aria-modal="true"]')).toBeNull();
});

it('keeps a nested active dialog accessible and restores its parent on unmount', () => {
  const view = (nested: boolean) => (
    <React.StrictMode>
      <Modal open title="Parent" onClose={vi.fn()}>
        {nested && <Modal open title="Child" onClose={vi.fn()}>Confirm</Modal>}
      </Modal>
    </React.StrictMode>
  );
  const { rerender } = render(view(true));
  expect(screen.getAllByRole('dialog')).toHaveLength(2);
  expectActiveModal('Child');
  rerender(view(false));
  expectActiveModal('Parent');
  rerender(view(true));
  expectActiveModal('Child');
});
