/**
 * AuthenticationProvider
 *
 * Context provider for authentication state and operations
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { AuthenticationService } from '../services/AuthenticationService';

export interface AuthUser {
  id: string;
  email: string;
  username?: string;
  roles?: string[];
  permissions?: string[];
  lastLogin?: Date;
}

export interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: Error | null;
  login: (email: string, password: string, mfaCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (email: string, password: string, username?: string) => Promise<void>;
  verifyMFA: (code: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export interface AuthenticationProviderProps {
  children: ReactNode;
  authService: AuthenticationService;
  /** Return an authenticated user only after server verification. */
  registerUser?: (email: string, password: string, username?: string) => Promise<AuthUser>;
  initialUser?: AuthUser | null;
  onAuthChange?: (user: AuthUser | null) => void;
}

/**
 * AuthenticationProvider - Manages authentication state and operations
 */
export const AuthenticationProvider: React.FC<AuthenticationProviderProps> = ({
  children,
  authService,
  registerUser,
  initialUser = null,
  onAuthChange,
}) => {
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const handleAuthChange = useCallback(
    (newUser: AuthUser | null) => {
      setUser(newUser);
      onAuthChange?.(newUser);
    },
    [onAuthChange]
  );

  // A response from a previous sign-in must never restore a session after logout.
  const attempt = React.useRef(0);
  const pendingSession = React.useRef<string | undefined>(undefined);
  const sessionToken = React.useRef('');
  const finishLogin = useCallback((result: Awaited<ReturnType<AuthenticationService['login']>>) => {
    if (result.success !== true || result.mfaRequired || !result.user?.id) {
      throw new Error('Authentication was not verified');
    }
    pendingSession.current = undefined;
    sessionToken.current = result.token ?? '';
    handleAuthChange({ ...result.user, lastLogin: new Date() });
  }, [handleAuthChange]);

  const verifyMFA = useCallback(async (code: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const session = pendingSession.current;
      if (!session) throw new Error('No pending MFA session');
      const result = await authService.verifyMFA(session, { code, method: 'totp' });
      if (session !== pendingSession.current) throw new Error('MFA session changed');
      finishLogin(result);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('MFA verification failed');
      setError(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [authService, finishLogin]);

  const login = useCallback(
    async (email: string, password: string, mfaCode?: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const current = ++attempt.current;
        pendingSession.current = undefined;
        const result = await authService.login({ email, password });
        if (current !== attempt.current) throw new Error('Login cancelled');
        if (result.mfaRequired) {
          const session = result.details?.sessionId;
          if (typeof session !== 'string' || !session) throw new Error('Missing MFA session');
          pendingSession.current = session;
          if (!mfaCode) throw new Error('MFA_REQUIRED');
          await verifyMFA(mfaCode);
        } else {
          finishLogin(result);
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Login failed');
        setError(error);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [authService, finishLogin, verifyMFA]
  );

  const logout = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      pendingSession.current = undefined;
      attempt.current++;
      const token = sessionToken.current;
      sessionToken.current = '';
      handleAuthChange(null);
      if (user) await authService.logout(token);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Logout failed');
      setError(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [authService, handleAuthChange, user]);

  const register = useCallback(
    async (email: string, password: string, username?: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const current = ++attempt.current;
        pendingSession.current = undefined;
        if (!registerUser) throw new Error('Registration provider unavailable');
        const registered = await registerUser(email, password, username);
        if (current !== attempt.current) throw new Error('Registration cancelled');
        if (!registered?.id || !registered.email) throw new Error('Registration was not verified');
        handleAuthChange(registered);
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Registration failed');
        setError(error);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [handleAuthChange, registerUser]
  );

  const resetPassword = useCallback(
    async (email: string) => {
      setIsLoading(true);
      setError(null);

      try {
        await authService.resetPassword(email);
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Password reset failed');
        setError(error);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [authService]
  );

  const updatePassword = useCallback(
    async (oldPassword: string, newPassword: string) => {
      setIsLoading(true);
      setError(null);

      try {
        await authService.updatePassword(oldPassword, newPassword);
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Password update failed');
        setError(error);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [authService]
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value: AuthContextValue = {
    user,
    isAuthenticated: user !== null,
    isLoading,
    error,
    login,
    logout,
    register,
    verifyMFA,
    resetPassword,
    updatePassword,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * useAuthentication - Hook to access authentication context
 */
export const useAuthentication = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuthentication must be used within AuthenticationProvider');
  }

  return context;
};

export default AuthenticationProvider;
