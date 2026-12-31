import type { FormValues, JSONSchema, JSONSchemaProperty } from './types';

const pad = (value: number) => String(value).padStart(2, '0');
const localDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Convert stored strings to the Date values expected by the picker controls. */
export function pickerDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== 'string' || !value) return null;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const timeOnly = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  let date: Date;
  if (dateOnly) {
    date = new Date(0);
    date.setFullYear(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    date.setHours(0, 0, 0, 0);
    if (localDate(date) !== value) return null;
  } else if (timeOnly) {
    const [, h, m, s = '0'] = timeOnly;
    if (+h > 23 || +m > 59 || +s > 59) return null;
    date = new Date(2000, 0, 1, +h, +m, +s);
  } else {
    date = new Date(value);
  }
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Validate stored values using the same calendar interpretation as the pickers. */
export function isValidDateValue(value: unknown, format: string): boolean {
  if (value instanceof Date) return !Number.isNaN(value.getTime());
  if (typeof value !== 'string') return false;
  if (format === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(value) && !!pickerDate(value);
  if (format === 'time') return /^\d{2}:\d{2}(?::\d{2})?$/.test(value) && !!pickerDate(value);
  if (format === 'date-time') {
    const parts = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/.exec(value);
    return !!parts && !!pickerDate(parts[1]) && +parts[2] < 24 && +parts[3] < 60 &&
      +(parts[4] || 0) < 60 && !Number.isNaN(new Date(value).getTime());
  }
  return false;
}

/** Serialize dates for submission and retain JSON value types and array entries. */
export function formatFormData(data: FormValues, schema: JSONSchema): FormValues {
  const formatted = { ...data };
  for (const [key, value] of Object.entries(data)) {
    const prop = schema.properties[key];
    if (!prop) continue;
    formatted[key] = formatValue(value, prop);
  }
  return formatted;
}

function isRecord(value: unknown): value is FormValues {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function formatValue(value: unknown, prop: JSONSchemaProperty): unknown {
    if (prop.type === 'object' && prop.properties && isRecord(value)) {
      return formatFormData(value, { type: 'object', properties: prop.properties });
    }
    if (prop.type === 'array' && prop.items?.type === 'object' && prop.items.properties && Array.isArray(value)) {
      const properties = prop.items.properties;
      return value.map(item => isRecord(item)
        ? formatFormData(item, { type: 'object', properties }) : item);
    }
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      if (prop.format === 'date') return localDate(value);
      else if (prop.format === 'date-time') return value.toISOString();
      else if (prop.format === 'time') {
        return `${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;
      }
    } else if ((prop.type === 'number' || prop.type === 'integer') && typeof value === 'string' &&
      value.trim() !== '' && Number.isFinite(Number(value))) {
      return Number(value);
    } else if ((prop['x-component'] === 'date-range-picker' || prop['x-component'] === 'dateRange') && Array.isArray(value)) {
      return value.map(item => item instanceof Date && !Number.isNaN(item.getTime()) ? localDate(item) : item);
    }
    return value;
}
