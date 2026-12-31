import React from 'react';
import { CaptchaWidget } from './CaptchaWidget';
import type { CaptchaCallbacks } from './useCaptchaWidget';

export interface HCaptchaProps extends CaptchaCallbacks {
  siteKey?: string;
  theme?: 'light' | 'dark';
  size?: 'normal' | 'compact';
}

/** hCaptcha widget. Verify returned tokens on the application server. */
export const HCaptcha: React.FC<HCaptchaProps> = props =>
  <CaptchaWidget {...props} provider="hcaptcha" theme={props.theme ?? 'light'} size={props.size ?? 'normal'} />;
HCaptcha.displayName = 'HCaptcha';
export default HCaptcha;
