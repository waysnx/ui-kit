import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Menu } from '../src/components/Menu';
import { Navbar } from '../src/components/Navbar';
import { Sidebar } from '../src/components/Sidebar';

const items = [{
  id: 'parent', label: 'Workspace', children: [{
    id: 'child', label: 'Projects', children: [{ id: 'leaf', label: 'Overview', href: '#overview' }],
  }],
}];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Navigation keyboard access', () => {
  it('closes the nearest expanded disclosure on Escape and restores focus', async () => {
    const user = userEvent.setup();
    render(<Menu items={items} />);
    const parent = screen.getByRole('button', { name: 'Workspace' });
    await user.click(parent);
    const child = screen.getByRole('button', { name: 'Projects' });
    await user.click(child);
    const link = screen.getByRole('link', { name: 'Overview' });
    link.focus();
    expect(document.activeElement).toBe(link);
    expect(document.getElementById(child.getAttribute('aria-controls')!)).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(child);
    expect(child.getAttribute('aria-expanded')).toBe('false');
    expect(parent.getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(parent);
    expect(parent.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the mobile navbar and returns focus to its toggle', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(<Navbar items={items} onMobileMenuToggle={onToggle} />);
    const toggle = screen.getByRole('button', { name: 'Toggle menu' });
    await user.click(toggle);
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!);
    expect(panel).toBeTruthy();
    const button = panel!.querySelector('button')!;
    button.focus();
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(onToggle.mock.calls).toEqual([[true], [false]]);
  });

  it('closes an empty mobile sidebar with Escape and restores its trigger', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    const user = userEvent.setup();
    render(<Sidebar items={[]} collapsible={false} />);
    await user.click(screen.getByRole('button', { name: 'Open sidebar' }));
    const close = screen.getByRole('button', { name: 'Close sidebar' });
    expect(document.activeElement).toBe(close);
    await user.keyboard('{Escape}');
    const open = screen.getByRole('button', { name: 'Open sidebar' });
    expect(document.activeElement).toBe(open);
    expect(document.getElementById(open.getAttribute('aria-controls')!)).toBeTruthy();
  });
});
