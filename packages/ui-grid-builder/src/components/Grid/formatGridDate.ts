/** Format a grid date using Intl, with support for the existing format tokens. */
export function formatGridDate(value: unknown, locale: string, format?: string,
  options?: Intl.DateTimeFormatOptions): string {
  if (value === null || value === undefined || value === '') return '';
  try {
    const dateOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    const date = value instanceof Date ? value : new Date(value as string | number);
    if (!Number.isFinite(date.getTime())) return String(value);
    if (dateOnly && date.toISOString().slice(0, 10) !== value) return String(value);
    // Date-only strings represent calendar dates in every time zone.
    const zone = dateOnly ? { timeZone: 'UTC' } : {};
    const intl = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...opts, ...zone });
    if (!format) return intl(options ?? { year: 'numeric', month: 'numeric', day: 'numeric' }).format(date);
    const part = (opts: Intl.DateTimeFormatOptions, type: Intl.DateTimeFormatPartTypes) =>
      intl({ ...opts, numberingSystem: 'latn' }).formatToParts(date).find(item => item.type === type)?.value ?? '';
    const get = (local: () => number, utc: () => number) => dateOnly ? utc() : local();
    const year = get(() => date.getFullYear(), () => date.getUTCFullYear());
    const month = get(() => date.getMonth() + 1, () => date.getUTCMonth() + 1);
    const day = get(() => date.getDate(), () => date.getUTCDate());
    const hour = get(() => date.getHours(), () => date.getUTCHours());
    const minute = get(() => date.getMinutes(), () => date.getUTCMinutes());
    const second = get(() => date.getSeconds(), () => date.getUTCSeconds());
    const pad = (n: number) => String(n).padStart(2, '0');
    const tokens: Record<string, string> = {
      yyyy: String(year), yy: pad(year % 100), MMMM: part({ month: 'long' }, 'month'),
      MMM: part({ month: 'short' }, 'month'), MM: pad(month), M: String(month),
      EEEE: part({ weekday: 'long' }, 'weekday'), EEE: part({ weekday: 'short' }, 'weekday'),
      dd: pad(day), d: String(day), HH: pad(hour), hh: pad(hour % 12 || 12),
      h: String(hour % 12 || 12), mm: pad(minute), ss: pad(second),
      a: part({ hour: 'numeric', hour12: true }, 'dayPeriod'),
      aa: part({ hour: 'numeric', hour12: true }, 'dayPeriod'),
    };
    return format.replace(/'([^']*)'|yyyy|yy|MMMM|MMM|MM|M|EEEE|EEE|dd|d|HH|hh|h|mm|ss|aa|a/g,
      (token, literal: string | undefined) => literal !== undefined ? literal : tokens[token]);
  } catch {
    return String(value);
  }
}
