import { useEffect, useRef, useState } from 'react';

type Provider = 'google' | 'hcaptcha' | 'turnstile';
type WidgetId = string | number;
interface WidgetApi {
  render: (container: HTMLElement, options: Record<string, unknown>) => WidgetId | undefined;
  reset?: (id: WidgetId) => void;
  remove?: (id: WidgetId) => void;
}

declare global {
  interface Window {
    grecaptcha?: {
      render: (container: HTMLElement, options: any) => number;
      reset: (widgetId?: number) => void;
      getResponse: (widgetId?: number) => string;
    };
    hcaptcha?: {
      render: (container: HTMLElement, options: any) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
      getResponse: (widgetId?: string) => string;
    };
    turnstile?: {
      render: (container: HTMLElement, options: any) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
      getResponse: (widgetId?: string) => string;
    };
  }
}

const urls: Record<Provider, string> = {
  google: 'https://www.google.com/recaptcha/api.js?render=explicit',
  hcaptcha: 'https://js.hcaptcha.com/1/api.js?render=explicit',
  turnstile: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
};
const loading = new Map<Provider, Promise<WidgetApi>>();

function getApi(provider: Provider): WidgetApi | undefined {
  if (typeof window === 'undefined') return undefined;
  const api = provider === 'google' ? window.grecaptcha : provider === 'hcaptcha' ? window.hcaptcha : window.turnstile;
  return api?.render ? api as unknown as WidgetApi : undefined;
}

function loadApi(provider: Provider): Promise<WidgetApi> {
  const ready = getApi(provider);
  if (ready) return Promise.resolve(ready);
  const pending = loading.get(provider);
  if (pending) return pending;
  const promise = new Promise<WidgetApi>((resolve, reject) => {
    const url = new URL(urls[provider]);
    const existing = Array.from(document.scripts).find(script => {
      try {
        const src = new URL(script.src);
        return src.origin === url.origin && src.pathname === url.pathname;
      } catch { return false; }
    });
    const script = existing || document.createElement('script');
    const cleanup = () => {
      clearTimeout(timeout);
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };
    const onError = () => {
      cleanup();
      if (!existing) script.remove();
      reject(new Error(`Failed to load ${provider} CAPTCHA`));
    };
    const onLoad = () => {
      const api = getApi(provider);
      if (!api) { onError(); return; }
      cleanup();
      resolve(api);
    };
    const timeout = setTimeout(onError, 15000);
    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);
    if (!existing) {
      script.src = urls[provider];
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });
  loading.set(provider, promise);
  // Share the request across mounted widgets; allow a later mount to retry failures.
  void promise.then(() => loading.delete(provider), () => loading.delete(provider));
  return promise;
}

export interface CaptchaCallbacks {
  onVerify?: (token: string) => void;
  onError?: (error: Error) => void;
  onExpire?: () => void;
}

export function useCaptchaWidget(
  provider: Provider, siteKey: string | undefined, theme: string, size: string, callbacks: CaptchaCallbacks
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    let widget: WidgetId | undefined;
    let api: WidgetApi | undefined;
    const container = containerRef.current;
    const fail = (reason: unknown) => {
      if (!active) return;
      const err = reason instanceof Error ? reason : new Error(`Failed to render ${provider} CAPTCHA`);
      setError(err.message);
      callbacksRef.current.onError?.(err);
    };
    setError('');
    if (!siteKey) {
      fail(new Error(`${provider} CAPTCHA siteKey is required`));
      return;
    }
    if (!container) return;
    void loadApi(provider).then(loaded => {
      if (!active) return;
      api = loaded;
      widget = api.render(container, {
        sitekey: siteKey, theme, size,
        callback: (token: string) => { if (active) callbacksRef.current.onVerify?.(token); },
        'expired-callback': () => { if (active) callbacksRef.current.onExpire?.(); },
        'error-callback': () => { if (active) callbacksRef.current.onError?.(new Error(`${provider} CAPTCHA verification failed`)); },
      });
    }).catch(fail);
    return () => {
      active = false;
      if (api && widget !== undefined) {
        try {
          if (api.remove) api.remove(widget);
          else api.reset?.(widget);
        } catch { /* The provider may already have removed the widget. */ }
      }
      container.replaceChildren();
    };
  }, [provider, siteKey, theme, size]);
  return { containerRef, error };
}
