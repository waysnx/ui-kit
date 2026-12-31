import React, { useContext } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Dashboard } from '../../ui-dashboard/src/components/Dashboard/Dashboard';
import { DashboardProvider, DashboardContext } from '../../ui-dashboard/src/context/DashboardContext';
import { serializeDashboardCSV } from '../../ui-dashboard/src/utils/export';

vi.mock('@waysnx/ui-i18n', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(cleanup);

function Probe() {
  const context = useContext(DashboardContext)!;
  return <button onClick={() => context.setTheme('dark')}>{context.theme}</button>;
}

describe('dashboard provider and CSV', () => {
  it('inherits the enclosing provider and supports isolated dashboards', () => {
    render(<DashboardProvider><Dashboard><Probe /></Dashboard>
      <Dashboard providerMode="independent" config={{ theme: 'light' }}><Probe /></Dashboard>
    </DashboardProvider>);
    fireEvent.click(screen.getAllByRole('button', { name: 'light' })[0]);
    expect(screen.getByRole('button', { name: 'dark' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'light' })).toBeTruthy();
  });

  it('does not re-emit filters when only callback identity changes', () => {
    const first = vi.fn(), second = vi.fn();
    const { rerender } = render(<Dashboard onFiltersChange={first} />);
    rerender(<Dashboard onFiltersChange={second} />);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it('escapes CSV and includes columns from later rows', () => {
    expect(serializeDashboardCSV([{ name: 'a,"b"\nnext', amount: -3 }, { name: '=SUM(A1)', extra: 'x' }]))
      .toBe('"name","amount","extra"\r\n"a,""b""\nnext",-3,\r\n"\'=SUM(A1)",,"x"');
    expect(() => serializeDashboardCSV([null as any])).toThrow();
  });
});
