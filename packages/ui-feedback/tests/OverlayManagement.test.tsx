import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Modal } from '../src/components/Modal/Modal';
import { Drawer } from '../src/components/Drawer/Drawer';

vi.mock('@waysnx/ui-i18n', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(() => { cleanup(); document.body.style.overflow = ''; document.body.style.paddingRight = ''; });

describe('shared overlay management', () => {
  it('keeps scrolling locked and restores focus when a drawer closes over a modal', () => {
    document.body.style.overflow = 'auto';
    const closeModal = vi.fn(), closeDrawer = vi.fn();
    const { rerender } = render(<Modal open title="Main" onClose={closeModal} showCloseButton={false}>
      <button>Open drawer</button>
    </Modal>);
    const opener = screen.getByRole('button', { name: 'Open drawer' });
    opener.focus();
    rerender(<><Modal open title="Main" onClose={closeModal} showCloseButton={false}>
      <button>Open drawer</button>
    </Modal><Drawer open title="Details" onClose={closeDrawer}>Content</Drawer></>);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closeDrawer).toHaveBeenCalledTimes(1);
    expect(closeModal).not.toHaveBeenCalled();
    expect(document.body.style.overflow).toBe('hidden');
    rerender(<><Modal open title="Main" onClose={closeModal} showCloseButton={false}>
      <button>Open drawer</button>
    </Modal><Drawer open={false} title="Details" onClose={closeDrawer}>Content</Drawer></>);
    expect(document.body.style.overflow).toBe('hidden');
    rerender(<><Modal open={false} onClose={closeModal}>Content</Modal></>);
    expect(document.body.style.overflow).toBe('auto');
  });

  it('restores the opener after closing a drawer', () => {
    const { rerender } = render(<><button>Launch</button><Drawer open={false} onClose={() => {}}>Body</Drawer></>);
    const launch = screen.getByText('Launch');
    launch.focus();
    rerender(<><button>Launch</button><Drawer open onClose={() => {}}>Body</Drawer></>);
    rerender(<><button>Launch</button><Drawer open={false} onClose={() => {}}>Body</Drawer></>);
    expect(document.activeElement).toBe(launch);
  });
});
