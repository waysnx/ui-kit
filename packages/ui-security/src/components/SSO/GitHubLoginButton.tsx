/**
 * GitHubLoginButton Component
 * 
 * GitHub OAuth login button.
 */

import { useVerifiedAction, type VerifiedResult } from '../../hooks/useVerifiedAction';
import React from 'react';
import { Button } from '@waysnx/ui-core';

export interface GitHubLoginButtonProps {
  /** Resolves only after application-side verification. */
  authenticate?: () => Promise<VerifiedResult>;
  /**
   * GitHub OAuth Client ID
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
 * GitHubLoginButton - GitHub OAuth login button
 */
export const GitHubLoginButton: React.FC<GitHubLoginButtonProps> = ({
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
       Continue with GitHub
    </Button>
  );
};

GitHubLoginButton.displayName = 'GitHubLoginButton';

export default GitHubLoginButton;
