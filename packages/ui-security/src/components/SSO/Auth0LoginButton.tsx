/**
 * Auth0LoginButton Component
 * 
 * Auth0 SSO login button.
 */

import { useVerifiedAction, type VerifiedResult } from '../../hooks/useVerifiedAction';
import React from 'react';
import { Button } from '@waysnx/ui-core';

export interface Auth0LoginButtonProps {
  /** Resolves only after application-side verification. */
  authenticate?: () => Promise<VerifiedResult>;
  /**
   * Auth0 Client ID
   */
  clientId?: string;
  /**
   * Auth0 domain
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
 * Auth0LoginButton - Auth0 SSO login button
 */
export const Auth0LoginButton: React.FC<Auth0LoginButtonProps> = ({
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
      [unlock] Continue with Auth0
    </Button>
  );
};

Auth0LoginButton.displayName = 'Auth0LoginButton';

export default Auth0LoginButton;
