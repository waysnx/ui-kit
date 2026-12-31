import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccessibilityProvider } from '../../context/AccessibilityProvider';
import { AccessibilityCenter } from '../../components/AccessibilityCenter/AccessibilityCenter';
import { DEFAULT_SETTINGS } from '../../utils/constants';

afterEach(cleanup);

describe('Accessibility center keyboard access', () => {
  it('moves between tabs and reports updated settings', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<AccessibilityProvider persistSettings={false}>
      <AccessibilityCenter variant="panel" onSettingsChange={onChange} />
    </AccessibilityProvider>);
    screen.getByRole('tab', { name: 'Profiles' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Settings' }));
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(document.activeElement?.id);
    await user.click(screen.getByRole('checkbox', { name: 'Magnifier' }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ magnifier: true }));
  });

  it('applies a custom profile supplied to the center', async () => {
    const user = userEvent.setup();
    const profile = { id: 'custom-test', name: 'Custom test', settings: { ...DEFAULT_SETTINGS, magnifier: true } };
    const onProfile = vi.fn();
    render(<AccessibilityProvider persistSettings={false}>
      <AccessibilityCenter variant="panel" customProfiles={[profile]} onProfileChange={onProfile} />
    </AccessibilityProvider>);
    await user.click(screen.getByRole('button', { name: 'Apply Custom test profile' }));
    expect(onProfile).toHaveBeenCalledWith(profile);
  });

  it('closes the modal with Escape and restores focus', async () => {
    const user = userEvent.setup();
    render(<AccessibilityProvider persistSettings={false}><AccessibilityCenter variant="modal" /></AccessibilityProvider>);
    const trigger = screen.getByRole('button', { name: 'Toggle accessibility settings' });
    await user.click(trigger);
    expect(document.activeElement).toBe(screen.getByRole('dialog', { name: 'Accessibility Settings' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the first available tab when profiles are disabled', () => {
    render(<AccessibilityProvider persistSettings={false}>
      <AccessibilityCenter variant="panel" showProfile={false} showQuickActions={false} />
    </AccessibilityProvider>);
    expect(screen.getByLabelText('Text Size')).toBeTruthy();
  });
});
