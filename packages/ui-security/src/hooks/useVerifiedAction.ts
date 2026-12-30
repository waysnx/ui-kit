import { useRef, useState } from 'react';

/** The application provider must verify the result with its server before reporting success. */
export interface VerifiedResult {
  success: boolean;
  token?: string;
  error?: Error;
}

export function useVerifiedAction(
  authenticate?: () => Promise<VerifiedResult>,
  onSuccess?: (result: VerifiedResult) => void,
  onError?: (error: Error) => void,
) {
  const [pending, setPending] = useState(false);
  const active = useRef(false);
  async function run() {
    if (!authenticate || active.current) return;
    active.current = true;
    setPending(true);
    let result: VerifiedResult;
    try {
      result = await authenticate();
      if (result?.success !== true) throw result?.error ?? new Error('Authentication was not verified');
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Authentication failed'));
      return;
    } finally {
      active.current = false;
      setPending(false);
    }
    onSuccess?.(result);
  }
  return { pending, run };
}
