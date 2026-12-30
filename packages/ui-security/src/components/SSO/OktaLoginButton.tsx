/**
 * OktaLoginButton Component
 * 
 * Okta SSO login button.
 */

import { useVerifiedAction, type VerifiedResult } from '../../hooks/useVerifiedAction';
import React from 'react';
import { Button } from '@waysnx/ui-core';

export interface OktaLoginButtonProps {
  /** Resolves only after application-side verification. */
  authenticate?: () => Promise<VerifiedResult>;
  /**
   * Okta Client ID
   */
  clientId?: string;
  /**
   * Okta domain
   */
  domain?: string;
  /**
   * Callback on successful login
   */
  onSuccess?: (response: any) => void;
  /**
   * Callback on login error
   */
  onError?: (error: Error) => void;
  /**
   * Button variant
   */
  variant?: 'primary' | 'outline' | 'ghost';
  /**
   * Show loading state
   */
  isLoading?: boolean;
}

/**
 * OktaLoginButton - Okta SSO login button
 */
export const OktaLoginButton: React.FC<OktaLoginButtonProps> = ({
  authenticate,
  clientId,
  domain,
  onSuccess,
  onError,
  variant = 'outline',
  isLoading = false,
}) => {
  const { pending, run } = useVerifiedAction(
    authenticate,
    onSuccess, onError,
  );

  return (
    <Button
      type="button"
      onClick={run}
      title={!authenticate ? 'Authentication provider unavailable' : undefined}
      variant={variant}
      disabled={isLoading || pending || !clientId || !domain || !authenticate}
    >
      [lock] Continue with Okta
    </Button>
  );
};

OktaLoginButton.displayName = 'OktaLoginButton';

export default OktaLoginButton;
