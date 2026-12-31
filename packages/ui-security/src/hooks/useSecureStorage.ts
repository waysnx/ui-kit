import { useCallback, useEffect, useRef, useState } from 'react';

export type StorageType = 'local' | 'session';

export interface UseSecureStorageOptions {
  storageType?: StorageType;
  /**
   * @deprecated Legacy Base64 encoding only. This provides no encryption or
   * confidentiality. Defaults to true for compatibility with existing values.
   */
  encrypt?: boolean;
  defaultValue?: any;
}

function getStorage(type: StorageType): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return type === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    // Storage may be blocked by browser privacy or security settings.
    return undefined;
  }
}

function decodeValue(raw: string, legacyEncoding: boolean): string {
  if (!legacyEncoding) return raw;
  if (raw.startsWith('ENC8:')) {
    const bytes = Uint8Array.from(atob(raw.slice(5)), char => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return raw.startsWith('ENC:') ? atob(raw.slice(4)) : raw;
}

function encodeValue(raw: string, legacyEncoding: boolean): string {
  if (!legacyEncoding) return raw;
  try {
    return 'ENC:' + btoa(raw);
  } catch {
    // Base64's binary-string API cannot encode arbitrary Unicode directly.
    const bytes = new TextEncoder().encode(raw);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return 'ENC8:' + btoa(binary);
  }
}

/** Legacy browser storage hook. Base64 encoding is not encryption. */
export function useSecureStorage<T = any>(key: string, options: UseSecureStorageOptions = {}) {
  const { storageType = 'local', encrypt = true, defaultValue = null } = options;
  const defaultRef = useRef<T>(defaultValue);
  defaultRef.current = defaultValue;
  // Match server and initial client markup. Read storage after hydration.
  const [value, setStoredValue] = useState<T>(defaultValue);
  const valueRef = useRef(value);

  const updateValue = useCallback((next: T) => {
    valueRef.current = next;
    setStoredValue(next);
  }, []);

  useEffect(() => {
    try {
      const raw = getStorage(storageType)?.getItem(key);
      updateValue(raw == null ? defaultRef.current : JSON.parse(decodeValue(raw, encrypt)) as T);
    } catch {
      updateValue(defaultRef.current);
    }
  }, [key, storageType, encrypt, updateValue]);

  const notify = useCallback((storage: Storage, newValue: string | null) => {
    // Preserve same-tab notifications for existing consumers.
    try {
      if (typeof window !== 'undefined' && typeof StorageEvent !== 'undefined') {
        window.dispatchEvent(new StorageEvent('storage', { key, newValue, storageArea: storage }));
      }
    } catch {
      // A notification failure must not turn a successful write into a failure.
    }
  }, [key]);

  const setValue = useCallback((next: T | ((previous: T) => T)) => {
    const storage = getStorage(storageType);
    if (!storage) return;
    try {
      const resolved = typeof next === 'function' ? (next as (previous: T) => T)(valueRef.current) : next;
      const json = JSON.stringify(resolved);
      if (json === undefined) return;
      const serialized = encodeValue(json, encrypt);
      storage.setItem(key, serialized);
      updateValue(resolved);
      notify(storage, serialized);
    } catch (error) {
      console.error(`Failed to write to ${storageType} storage:`, error);
    }
  }, [key, storageType, encrypt, updateValue, notify]);

  const removeValue = useCallback(() => {
    const storage = getStorage(storageType);
    if (!storage) return;
    try {
      storage.removeItem(key);
      updateValue(defaultRef.current);
      notify(storage, null);
    } catch (error) {
      console.error(`Failed to remove from ${storageType} storage:`, error);
    }
  }, [key, storageType, updateValue, notify]);

  // Clear only this hook's key. Other applications may share the same storage.
  return { value, setValue, removeValue, clear: removeValue };
}

export default useSecureStorage;
