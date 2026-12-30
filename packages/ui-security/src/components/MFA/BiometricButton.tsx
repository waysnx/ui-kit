/**
 * BiometricButton Component
 * 
 * Button to authenticate using biometric (fingerprint, face recognition).
 */

import { useVerifiedAction, type VerifiedResult } from '../../hooks/useVerifiedAction';
import React from 'react';
import { Button } from '@waysnx/ui-core';

export interface BiometricButtonProps {
  /** Resolves only after application-side verification. */
  authenticate?: (type: 'fingerprint' | 'face' | 'auto') => Promise<VerifiedResult>;
  /**
   * Biometric type
   */
  biometricType?: 'fingerprint' | 'face' | 'auto';
  /**
   * Button label
   */
  label?: string;
  /**
   * Button variant
   */
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  /**
   * Button size
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * Callback when authentication succeeds
   */
  onAuthSuccess?: (result: any) => void;
  /**
   * Callback when authentication fails
   */
  onAuthError?: (error: Error) => void;
  /**
   * Whether button is disabled
   */
  disabled?: boolean;
  /**
   * Custom loading message
   */
  loadingLabel?: string;
}

/**
 * BiometricButton - Authenticate using device biometrics
 * 
 * Uses WebAuthn API for secure biometric authentication
 */
export const BiometricButton: React.FC<BiometricButtonProps> = ({
  authenticate,
  biometricType = 'auto',
  label = 'Use Fingerprint',
  variant = 'primary',
  size = 'md',
  onAuthSuccess,
  onAuthError,
  disabled = false,
  loadingLabel = 'Authenticating...',
}) => {
  const [isSupported, setIsSupported] = React.useState(true);

  React.useEffect(() => {
    // Check if WebAuthn is supported
    const isWebAuthnSupported = window.PublicKeyCredential !== undefined;
    setIsSupported(isWebAuthnSupported);
  }, []);

  const { pending, run } = useVerifiedAction(
    authenticate ? () => authenticate(biometricType) : undefined,
    onAuthSuccess, onAuthError,
  );

  const getLabel = () => {
    if (biometricType === 'face') return 'Use Face Recognition';
    if (biometricType === 'fingerprint') return 'Use Fingerprint';
    return 'Use Biometric';
  };

  const getIcon = () => {
    if (biometricType === 'face') return '[touch]';
    if (biometricType === 'fingerprint') return '[touch]';
    return '[lock]';
  };

  return (
    <Button
      type="button"
      onClick={run}
      variant={variant}
      disabled={disabled || pending || !isSupported || !authenticate}
      title={!authenticate ? 'Authentication provider unavailable' : !isSupported ? 'Biometric authentication not supported' : undefined}
    >
      {getIcon()} {pending ? loadingLabel : label || getLabel()}
    </Button>
  );
};

BiometricButton.displayName = 'BiometricButton';

export default BiometricButton;
