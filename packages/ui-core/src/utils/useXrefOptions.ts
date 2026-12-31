import { useEffect, useRef, useState } from 'react';
import { getCachedOptions } from './xrefCache';

interface XrefOptions {
  fetchOptions?: (url: string) => Promise<any[]>;
  xrefUrl?: string;
  xrefIdProp?: string;
  xrefDisplayProp?: string;
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
  onError?: (error: Error) => void;
}

export function useXrefOptions<T>(
  propOptions: T[] | undefined,
  config: XrefOptions,
  mapOption: (item: any, id: string, display: string) => T,
) {
  const { fetchOptions, xrefUrl, xrefIdProp, xrefDisplayProp } = config;
  const callbacks = useRef(config);
  callbacks.current = config;
  const mapper = useRef(mapOption);
  mapper.current = mapOption;
  const [options, setOptions] = useState<T[]>(propOptions || []);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!fetchOptions || !xrefUrl || !xrefIdProp || !xrefDisplayProp || propOptions?.length) {
      setOptions(propOptions || []);
      setLoading(false);
      return () => { active = false; };
    }
    setOptions([]);
    setLoading(true);
    callbacks.current.onLoadStart?.();
    getCachedOptions(xrefUrl, fetchOptions).then(data => {
      if (!active) return;
      const rows = Array.isArray(data) ? data : (data as any)?.data || [];
      setOptions(rows.map((item: any) => mapper.current(item, xrefIdProp, xrefDisplayProp)));
      callbacks.current.onLoadEnd?.();
    }).catch(error => {
      if (active) callbacks.current.onError?.(error instanceof Error ? error : new Error(String(error)));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [propOptions, fetchOptions, xrefUrl, xrefIdProp, xrefDisplayProp]);

  return { options, loading };
}

export function sameOptionValue(a: string | number, b: string | number) {
  return String(a) === String(b);
}
