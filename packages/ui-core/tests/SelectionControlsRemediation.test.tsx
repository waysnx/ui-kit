import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Autocomplete } from '../src/components/Autocomplete/Autocomplete';
import { Checkbox } from '../src/components/Checkbox/Checkbox';
import { Radio } from '../src/components/Radio/Radio';
import { clearXrefCache } from '../src/utils/xrefCache';

vi.mock('@waysnx/ui-i18n', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(() => { cleanup(); clearXrefCache(); });

describe('selection control remediation', () => {
  it('supports opt-in value emission and composes input keyboard handlers', () => {
    const change = vi.fn();
    const keyDown = vi.fn();
    render(<Autocomplete label="City" options={[{ label: 'Mumbai', value: '1' }]}
      selectValueOnSelect onChange={change} onKeyDown={keyDown} />);
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(keyDown).toHaveBeenCalledTimes(2);
    expect(change).toHaveBeenCalledWith('1');
    expect((input as HTMLInputElement).value).toBe('Mumbai');
  });

  it('links errors and matches numeric and string group values', () => {
    const change = vi.fn();
    render(<><Checkbox groupLabel="Permissions" options={[{ label: 'Read', value: 1 }]}
      value={['1']} error="Required" onChange={change} />
      <Radio name="Level" options={[{ label: 'Basic', value: 2 }]} value="2" error="Invalid" /></>);
    const checkbox = screen.getByRole('checkbox', { name: 'Read' }) as HTMLInputElement;
    const radio = screen.getByRole('radio', { name: 'Basic' }) as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
    expect(radio.checked).toBe(true);
    expect(document.getElementById(checkbox.getAttribute('aria-describedby')!)?.textContent).toBe('Required');
    expect(document.getElementById(radio.getAttribute('aria-describedby')!)?.textContent).toBe('Invalid');
    expect(screen.getByRole('group', { name: 'Level' })).toBeTruthy();
    fireEvent.click(checkbox);
    expect(change).toHaveBeenCalledWith([]);
  });

  it('ignores stale autocomplete requests after the URL changes', async () => {
    let resolveOld!: (value: any[]) => void;
    const old = new Promise<any[]>(resolve => { resolveOld = resolve; });
    const fetchOptions = vi.fn((url: string) => url === '/old' ? old : Promise.resolve([{ id: 2, name: 'New' }]));
    const props = { label: 'City', fetchOptions, xrefIdProp: 'id', xrefDisplayProp: 'name' };
    const { rerender } = render(<Autocomplete {...props} xrefUrl="/old" />);
    rerender(<Autocomplete {...props} xrefUrl="/new" />);
    await waitFor(() => expect((screen.getByRole('combobox') as HTMLInputElement).disabled).toBe(false));
    resolveOld([{ id: 1, name: 'Old' }]);
    fireEvent.focus(screen.getByRole('combobox'));
    expect(await screen.findByRole('option', { name: 'New' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: 'Old' })).toBeNull();
  });
});
