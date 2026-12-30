/**
 * SecurityKeyButton Component
 * 
 * Button to authenticate using hardware security key (FIDO2/WebAuthn).
 */

import { useVerifiedAction, type VerifiedResult } from '../../hooks/useVerifiedAction';
import React from 'react';
import { Button } from '@waysnx/ui-core';

export interface SecurityKeyButtonProps {
  /** Resolves only after application-side verification. */
  authenticate?: (challenge: string) => Promise<VerifiedResult>;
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
  /**
   * Challenge from server (required for WebAuthn)
   */
  challenge?: string;
}

/**
 * SecurityKeyButton - Authenticate using FIDO2/WebAuthn security key
 */
export const SecurityKeyButton: React.FC<SecurityKeyButtonProps> = ({
  authenticate,
  label = 'Insert Security Key',
  variant = 'primary',
  size = 'md',
  onAuthSuccess,
  onAuthError,
  disabled = false,
  loadingLabel = 'Waiting for security key...',
  challenge,
}) => {
  const [isSupported, setIsSupported] = React.useState(true);

  React.useEffect(() => {
    // Check if WebAuthn is supported
    const isWebAuthnSupported = window.PublicKeyCredential !== undefined;
    setIsSupported(isWebAuthnSupported);
  }, []);

  const { pending, run } = useVerifiedAction(
    authenticate && challenge ? () => authenticate(challenge) : undefined,
    onAuthSuccess, onAuthError,
  );

  return (
    <div>
      <Button
        type="button"
        onClick={run}
        variant={variant}
        disabled={disabled || pending || !isSupported || !authenticate || !challenge}
        title={!authenticate ? 'Authentication provider unavailable' : !isSupported ? 'Security key authentication not supported' : undefined}
      >
        🔒 {pending ? loadingLabel : label}
      </Button>
    </div>
  );
};

SecurityKeyButton.displayName = 'SecurityKeyButton';

export default SecurityKeyButton;
