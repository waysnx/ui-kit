import { useRoute } from '../../hooks/useRoute';
import type { RoutePlannerProps } from '../../types';

export function RoutePlanner({
  stops = [], mode = 'driving', showGetDirections = true, calculateRoute, onCalculate, className = '',
}: RoutePlannerProps) {
  const { result, disabled, calculate, message } = useRoute(
    stops.map(stop => stop.address), mode, calculateRoute, route => onCalculate?.([route]),
  );

  return (
    <div className={`wx-adv-route-planner ${className}`}>
      <div className="wx-adv-route-planner__stops">
        {stops.map((stop, i) => (
          <div key={stop.id}>
            <div className="wx-adv-route-planner__stop">
              <div className={`wx-adv-route-planner__stop-dot ${i === 0 ? 'wx-adv-route-planner__stop-dot--start' : ''}`} />
              <span style={{ fontSize: 13 }}>{stop.address.formatted}</span>
            </div>
            {i < stops.length - 1 && <div className="wx-adv-route-planner__stop-line" />}
          </div>
        ))}
      </div>

      {result && (
        <div className="wx-adv-route-planner__summary">
          <div>
            <div style={{ fontSize: 12, color: 'var(--wx-color-text-muted)' }}>Total Distance</div>
            <div style={{ fontWeight: 600 }}>{result.distance}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--wx-color-text-muted)' }}>Est. Duration</div>
            <div style={{ fontWeight: 600 }}>{result.duration}</div>
          </div>
        </div>
      )}

      {showGetDirections && message && <div role="status">{message}</div>}
      {showGetDirections && (
        <button className="wx-adv-route-planner__btn" onClick={calculate} disabled={disabled} type="button">
          Get Directions
        </button>
      )}
    </div>
  );
}
