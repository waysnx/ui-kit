import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { DistanceCalculator } from '../../ui-maps/src/components/DistanceCalculator/DistanceCalculator';
import { RoutePlanner } from '../../ui-maps/src/components/RoutePlanner/RoutePlanner';
import { MapsProvider } from '../../ui-maps/src/providers/MapsProvider';

afterEach(cleanup);

const from = { formatted: 'A' }, to = { formatted: 'B' };
const stops = [from, to].map((address, order) => ({ address, order, id: String(order) }));
const route = { distance: '1.2 km', duration: '15 min', distanceMeters: 1200, durationSeconds: 900 };

it('disables both actions without a routing provider', () => {
  const view = render(<><DistanceCalculator from={from} to={to} /><RoutePlanner stops={stops} /></>);
  for (const name of ['Calculate', 'Get Directions']) {
    expect((view.getByRole('button', { name }) as HTMLButtonElement).disabled).toBe(true);
  }
  expect(view.getAllByRole('status')).toHaveLength(2);
});

it('uses ordered stops and the selected mode with the context provider', async () => {
  const calculateRoute = vi.fn().mockResolvedValue(route);
  const onCalculate = vi.fn();
  const view = render(<MapsProvider config={{ calculateRoute }}>
    <RoutePlanner stops={stops} mode="walking" onCalculate={onCalculate} />
  </MapsProvider>);
  fireEvent.click(view.getByText('Get Directions'));
  expect(await view.findByText(route.distance)).toBeTruthy();
  expect(calculateRoute).toHaveBeenCalledWith([from, to], 'walking');
  expect(onCalculate).toHaveBeenCalledWith([route]);
});

it('rejects stale results, invalid units and errors before allowing a retry', async () => {
  let finish!: (value: typeof route) => void;
  const calculateRoute = vi.fn().mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce({ ...route, distanceMeters: -1 }).mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(route);
  const onCalculate = vi.fn();
  const view = render(<DistanceCalculator from={from} to={to} calculateRoute={calculateRoute} onCalculate={onCalculate} />);
  const button = view.getByText('Calculate');
  fireEvent.click(button);
  fireEvent.change(view.getByLabelText('To address'), { target: { value: 'C' } });
  await act(async () => { finish(route); });
  for (let i = 0; i < 2; i++) {
    fireEvent.click(button);
    await view.findByText(/Unable to calculate/);
    expect(onCalculate).not.toHaveBeenCalled();
  }
  fireEvent.click(button);
  await view.findByText(route.duration);
  expect(onCalculate).toHaveBeenCalledTimes(1);
  expect(onCalculate).toHaveBeenCalledWith(route);
  expect(calculateRoute).toHaveBeenLastCalledWith([from, { formatted: 'C' }], 'driving');
});
