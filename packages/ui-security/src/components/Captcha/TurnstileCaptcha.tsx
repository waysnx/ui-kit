import React from 'react';
import { CaptchaWidget } from './CaptchaWidget';
import type { CaptchaCallbacks } from './useCaptchaWidget';

export interface TurnstileCaptchaProps extends CaptchaCallbacks {
  siteKey?: string;
  theme?: 'light' | 'dark';
  size?: 'normal' | 'compact';
}

/** Cloudflare Turnstile widget. Verify returned tokens on the application server. */
export const TurnstileCaptcha: React.FC<TurnstileCaptchaProps> = props =>
  <CaptchaWidget {...props} provider="turnstile" theme={props.theme ?? 'light'} size={props.size ?? 'normal'} />;
TurnstileCaptcha.displayName = 'TurnstileCaptcha';
export default TurnstileCaptcha;
