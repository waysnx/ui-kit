/**
 * CaptchaContainer Component
 * 
 * Container to switch between different CAPTCHA providers.
 */

import React from 'react';

import { GoogleCaptcha } from './GoogleCaptcha';
import { TurnstileCaptcha } from './TurnstileCaptcha';
import { HCaptcha } from './HCaptcha';
import type { CaptchaCallbacks } from './useCaptchaWidget';

export type CaptchaProvider = 'google' | 'turnstile' | 'hcaptcha';

export interface CaptchaContainerProps extends CaptchaCallbacks {
  /**
   * CAPTCHA provider to use
   */
  provider?: CaptchaProvider;
  /**
   * Site key for the provider
   */
  siteKey?: string;
  /**
   * Callback on verification
   */
  onVerify?: (token: string) => void;
  /**
   * Theme
   */
  theme?: 'light' | 'dark';
  /**
   * Size
   */
  size?: 'normal' | 'compact';
}

/**
 * CaptchaContainer - Container for switching CAPTCHA providers
 */
export const CaptchaContainer: React.FC<CaptchaContainerProps> = ({
  provider = 'google',
  siteKey,
  onVerify,
  onError,
  onExpire,
  theme = 'light',
  size = 'normal',
}) => {
  if (!siteKey) {
    return (
      <div
        style={{
          padding: 16,
          background: 'var(--wx-color-warning, #f59e0b)',
          borderRadius: 8,
          textAlign: 'center',
        }}
      >
        <span style={{ fontSize: '0.875rem', color: '#fff' }}>
          CAPTCHA siteKey is required
        </span>
      </div>
    );
  }

  return (
    <div>
      {provider === 'google' && (
        <GoogleCaptcha
          siteKey={siteKey}
          onVerify={onVerify}
          onError={onError}
          onExpire={onExpire}
          theme={theme}
          size={size === 'compact' ? 'compact' : 'normal'}
        />
      )}

      {provider === 'turnstile' && (
        <TurnstileCaptcha
          siteKey={siteKey}
          onVerify={onVerify}
          onError={onError}
          onExpire={onExpire}
          theme={theme}
          size={size === 'compact' ? 'compact' : 'normal'}
        />
      )}

      {provider === 'hcaptcha' && (
        <HCaptcha
          siteKey={siteKey}
          onVerify={onVerify}
          onError={onError}
          onExpire={onExpire}
          theme={theme}
          size={size === 'compact' ? 'compact' : 'normal'}
        />
      )}
    </div>
  );
};

CaptchaContainer.displayName = 'CaptchaContainer';

export default CaptchaContainer;
