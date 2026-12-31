import React from 'react';
import { useCaptchaWidget, type CaptchaCallbacks } from './useCaptchaWidget';

interface CaptchaWidgetProps extends CaptchaCallbacks {
  provider: 'google' | 'hcaptcha' | 'turnstile';
  siteKey?: string;
  theme: 'light' | 'dark';
  size: 'normal' | 'compact' | 'invisible';
}

export function CaptchaWidget({ provider, siteKey, theme, size, ...callbacks }: CaptchaWidgetProps) {
  const { containerRef, error } = useCaptchaWidget(provider, siteKey, theme, size, callbacks);
  return (
    <>
      {error && <div role="alert" style={{ color: 'var(--wx-color-error, #b91c1c)' }}>{error}</div>}
      <div ref={containerRef} style={{ display: 'flex', justifyContent: 'center', padding: 12 }} />
    </>
  );
}
