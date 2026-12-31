import React, { useEffect, useMemo, useState } from 'react';
import { resolveField } from './DynamicField';
import type { FetchOptions, FormOption, JSONSchemaProperty } from './types';

export function fieldDependencies(property: JSONSchemaProperty): string[] {
  const declared = property['x-depends-on'];
  const names = typeof declared === 'string' ? [declared] : declared || [];
  const placeholders = Array.from((property['x-xref-url'] || '').matchAll(/\{([^{}]+)\}/g), match => match[1]);
  return [...new Set([...names, ...placeholders])];
}

export function dependencyUrl(url: string, data: Record<string, any>, dependencies: string[]): string {
  const used = new Set<string>();
  const resolved = url.replace(/\{([^{}]+)\}/g, (_, name: string) => {
    used.add(name);
    return encodeURIComponent(String(data[name] ?? ''));
  });
  const params = dependencies.filter(name => !used.has(name))
    .map(name => encodeURIComponent(name) + '=' + encodeURIComponent(String(data[name] ?? '')));
  return params.length ? resolved + (resolved.includes('?') ? '&' : '?') + params.join('&') : resolved;
}

async function fetchDefault(url: string): Promise<any[]> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Unable to load options.');
  return response.json();
}

export function DependentField({
  name, property, value, data, onChange, required, disabled, error, fetchOptions, translations,
}: {
  name: string;
  property: JSONSchemaProperty;
  value: any;
  data: Record<string, any>;
  onChange: (value: any) => void;
  required: boolean;
  disabled: boolean;
  error?: string;
  fetchOptions?: FetchOptions;
  translations?: Record<string, string>;
}) {
  const dependencies = fieldDependencies(property);
  const ready = dependencies.every(name => {
    const value = data[name];
    return value !== undefined && value !== null && value !== '' && (!Array.isArray(value) || value.length > 0);
  });
  const template = property['x-xref-url'];
  const url = ready && template ? dependencyUrl(template, data, dependencies) : undefined;
  const cache = useMemo(() => new Map<string, Promise<any[]>>(), [fetchOptions]);
  const [result, setResult] = useState<{
    url: string; cache: typeof cache; options: FormOption[]; error?: string;
  }>();

  useEffect(() => {
    if (!url) return;
    let active = true;
    let request = cache.get(url);
    if (!request) {
      request = Promise.resolve().then(() => (fetchOptions || fetchDefault)(url));
      cache.set(url, request);
    }
    request.then(response => {
      if (!active) return;
      const rows = Array.isArray(response) ? response : (response as any)?.data || [];
      const id = property['x-xref-id-prop'];
      const display = property['x-xref-display-prop'];
      const options: FormOption[] = rows.flatMap((row: any) => {
        const value = id ? row?.[id] : row?.value;
        const label = display ? row?.[display] : row?.label;
        return (typeof value === 'string' || typeof value === 'number') && label != null
          ? [{ value, label: String(label) }] : [];
      });
      setResult({ url, cache, options });
    }).catch(() => {
      cache.delete(url);
      if (active) setResult({ url, cache, options: [], error: 'Unable to load options.' });
    });
    return () => { active = false; };
  }, [url, cache, fetchOptions, property['x-xref-id-prop'], property['x-xref-display-prop']]);

  const current = result && result.url === url && result.cache === cache ? result : undefined;
  // Supply resolved options to the control to avoid a second xref request.
  const resolved = { ...property, 'x-xref-url': undefined,
    ...(template ? { options: current?.options || [] } : {}) };
  const field = resolveField(name, resolved, value, onChange, required,
    disabled || !ready || (!!template && !current), error, undefined, translations);
  return <>{field.component}{current?.error && <span role="alert">{current.error}</span>}</>;
}
