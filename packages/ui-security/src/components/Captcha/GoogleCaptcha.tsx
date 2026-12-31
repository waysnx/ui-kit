import React from 'react';
import { CaptchaWidget } from './CaptchaWidget';
import type { CaptchaCallbacks } from './useCaptchaWidget';

export interface GoogleCaptchaProps extends CaptchaCallbacks {
  siteKey?: string;
  theme?: 'light' | 'dark';
  size?: 'normal' | 'compact' | 'invisible';
}

/** Google reCAPTCHA widget. Verify returned tokens on the application server. */
export const GoogleCaptcha: React.FC<GoogleCaptchaProps> = props =>
  <CaptchaWidget {...props} provider="google" theme={props.theme ?? 'light'} size={props.size ?? 'normal'} />;
GoogleCaptcha.displayName = 'GoogleCaptcha';
export default GoogleCaptcha;
