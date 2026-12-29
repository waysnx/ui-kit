import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DatePicker } from '../src/components/DatePicker';
import { DateRangePicker } from '../src/components/DateRangePicker';
import { TimePicker } from '../src/components/TimePicker';
import { DateTimePicker } from '../src/components/DateTimePicker';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('shares the calendar across picker types and preserves current props during loading', async () => {
  const date = new Date(2026, 11, 24, 10, 30);
  const change = vi.fn();
  const fields = (value: Date | null) => (
    <>
      <DatePicker label="Date" value={value} onChange={change} />
      <DateRangePicker label="Range" startDate={value} endDate={value} />
      <TimePicker label="Time" value={value} disabled />
      <DateTimePicker label="Appointment" value={value} />
    </>
  );
  const view = render(fields(null));
  expect(view.container.querySelectorAll('input[aria-busy]')).toHaveLength(4);
  view.rerender(fields(date));
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(view.container.querySelectorAll('.react-datepicker__input-container input')).toHaveLength(4);
  const [day, range, time, appointment] = screen.getAllByRole<HTMLInputElement>('textbox');
  expect(day.value).toBe('12/24/2026');
  expect(range.value).toContain('2026');
  expect(time.disabled).toBe(true);
  expect(time.value).toContain('10:30');
  expect(appointment.value).toContain('2026');
  act(() => day.focus());
  view.rerender(fields(null));
  expect(document.activeElement).toBe(day);
  expect(day.value).toBe('');
  expect(change).not.toHaveBeenCalled();
  fireEvent.change(day, { target: { value: '12/25/2026' } });
  expect(change.mock.calls[0][0]).toEqual(new Date(2026, 11, 25));
}, 15000);

it.each([
  ['MM/dd/yyyy h:mm aa', '2:30 PM'],
  ['dd/MM/yyyy HH:mm', '14:30'],
  ['yyyy-MM-dd h:mm aa', '2:30 PM'],
  ["yyyy-MM-dd 'HH:mm' h:mm aa", '2:30 PM'],
])('uses only the time tokens from %s in the time list', async (dateFormat, expected) => {
  // jsdom has no layout observer for the calendar popup.
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  render(<DateTimePicker label="Visit" hint="Local time" dateFormat={dateFormat}
    value={new Date(2026, 2, 10, 14, 30)} />);
  await act(async () => { await vi.dynamicImportSettled(); });
  const input = screen.getByRole('textbox', { name: 'Visit', description: 'Local time' });
  fireEvent.click(input);
  expect(document.querySelector('.react-datepicker__time-list-item--selected')?.textContent).toBe(expected);
});

it('allows retry after a failed calendar download without submitting the form', async () => {
  vi.resetModules();
  vi.doMock('react-datepicker', () => { throw new Error('Download failed'); });
  try {
    const { default: LazyCalendar } = await import('../src/components/LazyCalendar');
    const submit = vi.fn();
    render(
      <form onSubmit={submit}>
        <LazyCalendar placeholderText="Start date" onChange={vi.fn()} />
      </form>
    );
    const retry = await screen.findByRole('button', { name: /Start date/ });
    vi.doUnmock('react-datepicker');
    fireEvent.click(retry);
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(screen.getByRole<HTMLInputElement>('textbox').disabled).toBe(false);
    expect(submit).not.toHaveBeenCalled();
  } finally {
    vi.doUnmock('react-datepicker');
  }
}, 15000);
