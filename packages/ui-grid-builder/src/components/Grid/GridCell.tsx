import React from 'react';
import type { GridColumn } from '../../types';

import { formatGridDate } from './formatGridDate';

interface GridCellProps {
  locale?: string;
  value: any;
  col: GridColumn;
  row: Record<string, any>;
}

export function GridCell({ value, col, row, locale = 'en' }: GridCellProps): React.ReactElement {
  if (col.render) return <>{col.render(value, row)}</>;

  switch (col.type) {
    case 'badge': {
      if (value === null || value === undefined) return <span />;
      const key = String(value).toLowerCase();
      const map = col.badgeMap?.[key] || col.badgeMap?.[String(value)];
      const label = map?.label ?? String(value);
      if (map) {
        return (
          <span
            className="wx-grid-badge"
            style={{ color: map.color, background: map.bg, borderColor: map.color }}
          >
            {label}
          </span>
        );
      }
      return <span className="wx-grid-badge wx-grid-badge--default">{label}</span>;
    }

    case 'currency': {      if (value === null || value === undefined) return <span />;
      const decimals = col.decimals ?? 2;
      const formatted = Number(value).toLocaleString(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
      const symbol = col.currencySymbol || '$';
      return (
        <span>
          {col.currencyPosition === 'end' ? `${formatted}${symbol}` : `${symbol}${formatted}`}
        </span>
      );
    }

    case 'percentage': {
      if (value === null || value === undefined) return <span />;
      const decimals = col.decimals ?? 1;
      return <span>{Number(value).toFixed(decimals)}%</span>;
    }

    case 'email': {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return value && emailRegex.test(String(value))
        ? <span className="wx-grid-cell-email"><a href={`mailto:${value}`}>{value}</a></span>
        : <span>{value !== null && value !== undefined ? String(value) : ''}</span>;
    }

    case 'date':
      return <span>{formatGridDate(value, locale, col.dateFormat, col.dateTimeOptions)}</span>;

    case 'boolean':
      return (
        <span className={`wx-grid-cell-boolean ${value ? 'wx-grid-cell-boolean--true' : 'wx-grid-cell-boolean--false'}`}>
          {value ? '✓' : '✗'}
        </span>
      );

    case 'image':
      return value
        ? <span className="wx-grid-cell-image"><img src={value} alt="" /></span>
        : <span />;

    case 'number':
      return <span>{value !== null && value !== undefined ? Number(value).toLocaleString(locale) : ''}</span>;

    default:
      return <span>{value !== null && value !== undefined ? String(value) : ''}</span>;
  }
}
