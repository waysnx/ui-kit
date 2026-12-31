import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ContextMenu } from '../../ui-navigation/src/components/ContextMenu/ContextMenu';
import { Wizard, WizardStep } from '../../ui-layout/src/components/Wizard/Wizard';

vi.mock('@waysnx/ui-i18n', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(cleanup);

describe('context menu and wizard accessibility', () => {
  it('navigates expanded items, skips disabled items and restores focus', () => {
    const close = vi.fn(), select = vi.fn();
    const items = [{ id: 'parent', label: 'Parent', children: [{ id: 'child', label: 'Child' }] },
      { id: 'disabled', label: 'Disabled', disabled: true }, { id: 'last', label: 'Last' }];
    const { rerender } = render(<><button>Launch</button><ContextMenu items={items} isOpen={false} /></>);
    const launch = screen.getByText('Launch');
    launch.focus();
    rerender(<><button>Launch</button><ContextMenu items={items} isOpen position={{ x: 10, y: 10 }}
      onClose={close} onItemClick={select} /></>);
    const parent = screen.getByRole('menuitem', { name: 'Parent' });
    expect(document.activeElement).toBe(parent);
    fireEvent.keyDown(parent, { key: 'ArrowRight' });
    fireEvent.keyDown(parent, { key: 'ArrowRight' });
    const child = screen.getByRole('menuitem', { name: 'Child' });
    expect(document.activeElement).toBe(child);
    fireEvent.click(child);
    expect(select).toHaveBeenCalledWith(items[0].children![0]);
    expect(close).toHaveBeenCalled();
    rerender(<><button>Launch</button><ContextMenu items={items} isOpen={false} /></>);
    expect(document.activeElement).toBe(launch);
  });

  it('supports keyboard backtracking in the wizard', () => {
    const change = vi.fn();
    render(<Wizard onStepChange={change}>
      <WizardStep id="one" title="First">First content</WizardStep>
      <WizardStep id="two" title="Second">Second content</WizardStep>
    </Wizard>);
    fireEvent.click(screen.getByRole('button', { name: 'wizard.next' }));
    const first = screen.getByRole('button', { name: /First.*completed/ });
    fireEvent.keyDown(first, { key: 'Enter' });
    expect(screen.getByText('First content')).toBeTruthy();
    expect(change).toHaveBeenLastCalledWith(0);
  });
});
