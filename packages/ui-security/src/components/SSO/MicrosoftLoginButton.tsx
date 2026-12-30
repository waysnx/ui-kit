/**
 * MicrosoftLoginButton Component
 * 
 * Microsoft/Azure AD OAuth login button.
 */

import { useVerifiedAction, type VerifiedResult } from '../../hooks/useVerifiedAction';
import React from 'react';
import { Button } from '@waysnx/ui-core';

export interface MicrosoftLoginButtonProps {
  /** Resolves only after application-side verification. */
  authenticate?: () => Promise<VerifiedResult>;
  /**
   * Microsoft OAuth Client ID
   */
  clientId?: string;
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
 * MicrosoftLoginButton - Microsoft OAuth login button
 */
export const MicrosoftLoginButton: React.FC<MicrosoftLoginButtonProps> = ({
  authenticate,
  clientId,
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
      disabled={isLoading || pending || !clientId || !authenticate}
    >
      ⚠ Continue with Microsoft
    </Button>
  );
};

MicrosoftLoginButton.displayName = 'MicrosoftLoginButton';

export default MicrosoftLoginButton;
