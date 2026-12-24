import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Menu } from '../src/components/Menu';
import { Sidebar } from '../src/components/Sidebar';
import type { NavigationItem } from '../src/types';

const items: NavigationItem[] = [{
  id: 'parent', label: 'Workspace', href: '#workspace', children: [{
    id: 'projects', label: 'Projects', children: [{
      id: 'planning', label: 'Planning', children: [{ id: 'overview', label: 'Overview', href: '#overview' }],
    }],
  }],
}];

afterEach(cleanup);

describe('Nested navigation regression', () => {
  it('keeps active state on the selected ID and expands each level independently', async () => {
    const user = userEvent.setup();
    const onActiveChange = vi.fn();
    render(<Menu items={items} activeItem={items[0]} onActiveChange={onActiveChange} />);
    await user.click(screen.getByRole('button', { name: 'Expand Workspace' }));
    expect(screen.getByRole('button', { name: 'Projects' }).getAttribute('aria-expanded')).toBe('false');
    await user.click(screen.getByRole('button', { name: 'Projects' }));
    await user.click(screen.getByRole('button', { name: 'Planning' }));
    expect(screen.getByRole('link', { name: 'Overview' }).getAttribute('aria-current')).toBeNull();
    await user.click(screen.getByRole('link', { name: 'Overview' }));
    expect(onActiveChange).toHaveBeenCalledWith(expect.objectContaining({ id: 'overview' }));
    expect(screen.getByRole('link', { name: 'Workspace' }).getAttribute('aria-current')).toBe('page');
    await user.click(screen.getByRole('button', { name: 'Collapse Workspace' }));
    expect(screen.queryByRole('link', { name: 'Overview' })).toBeNull();
  });

  it('keeps parent navigation separate from expansion', async () => {
    const user = userEvent.setup();
    const onActiveChange = vi.fn();
    render(<Menu items={items} onActiveChange={onActiveChange} />);
    await user.click(screen.getByRole('link', { name: 'Workspace' }));
    expect(onActiveChange).toHaveBeenCalledWith(items[0]);
    expect(screen.queryByRole('button', { name: 'Projects' })).toBeNull();
  });

  it('keeps iconless items accessible in the collapsed sidebar', async () => {
    const user = userEvent.setup();
    render(<Sidebar items={items} defaultCollapsed collapsedWidth={64} />);
    const toggle = screen.getByRole('button', { name: 'Workspace' });
    expect(toggle.textContent).toBe('W');
    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Projects' }).textContent).toBe('P');
    await user.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(screen.getByRole('link', { name: 'Workspace' })).toBeTruthy();
  });

  it('does not navigate disabled links and handles visibility changes', async () => {
    const user = userEvent.setup();
    const callback = vi.fn();
    const { rerender } = render(<Menu items={[{ id: 'x', label: 'X', hidden: true }]} onItemClick={callback} />);
    expect(screen.queryByText('X')).toBeNull();
    rerender(<Menu items={[{ id: 'x', label: 'X', disabled: true, href: '#x' }]} onItemClick={callback} />);
    const control = screen.getByText('X').closest('a')!;
    expect(control.hasAttribute('href')).toBe(false);
    await user.click(control);
    expect(callback).not.toHaveBeenCalled();
  });
});

describe('Responsive sidebar', () => {
  it('opens and closes mobile navigation and restores trigger focus', async () => {
    const original = window.matchMedia;
    const query = {
      matches: true, media: '(max-width: 768px)', onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    };
    window.matchMedia = vi.fn(() => query) as typeof window.matchMedia;
    try {
      const user = userEvent.setup();
      render(<Sidebar items={items} />);
      const open = await screen.findByRole('button', { name: 'Open sidebar' });
      await user.click(open);
      expect(document.activeElement).toBe(within(screen.getByRole('complementary', { name: 'Sidebar navigation' })).getByRole('button', { name: 'Close sidebar' }));
      await user.keyboard('{Escape}');
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open sidebar' }));
    } finally {
      window.matchMedia = original;
    }
  });
});
