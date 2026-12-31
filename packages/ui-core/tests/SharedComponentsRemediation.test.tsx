import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Drawer } from '../../ui-feedback/src/components/Drawer/Drawer';
import { ConfiguredDrawer } from '../../ui-feedback/src/components/Drawer/ConfiguredDrawer';
import { ConfiguredTabs } from '../../ui-layout/src/components/Tabs/ConfiguredTabs';
import { Breadcrumb } from '../../ui-layout/src/components/Breadcrumb/Breadcrumb';
import { NavigationBreadcrumb } from '../../ui-layout/src/components/Breadcrumb/NavigationBreadcrumb';

vi.mock('@waysnx/ui-i18n', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(cleanup);

describe('shared navigation components', () => {
  it('preserves feedback and navigation drawer contracts', () => {
    const close = vi.fn();
    const { rerender } = render(<Drawer open onClose={close} title="Details" testId="drawer">Body</Drawer>);
    expect(screen.getByRole('dialog', { name: 'Details' })).toBe(screen.getByTestId('drawer'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(close).toHaveBeenCalledTimes(1);
    rerender(<ConfiguredDrawer isOpen={false}>Body</ConfiguredDrawer>);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps configured tab relationships unique and emits changes once', () => {
    const change = vi.fn();
    render(<ConfiguredTabs tabs={[{ id: 'a', label: 'A', content: 'First' },
      { id: 'b', label: 'B', content: 'Second' }]} onTabChange={change} />);
    const tab = screen.getByRole('tab', { name: 'A' });
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(tab.id);
    fireEvent.keyDown(tab, { key: 'ArrowRight' });
    expect(change).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('tabpanel').textContent).toBe('Second');
  });

  it('preserves both breadcrumb prop shapes', () => {
    render(<><Breadcrumb items={[{ label: 'Home' }]} />
      <NavigationBreadcrumb items={[{ id: 'home', label: 'Home' }]} /></>);
    expect(screen.getAllByText('Home')).toHaveLength(2);
  });
});
