/**
 * MFAProvider
 *
 * Context provider for multi-factor authentication
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { MFAConfiguration, MFAVerificationRequest } from '../types/mfa';

export interface MFAContextValue {
  mfaConfig: MFAConfiguration | null;
  isVerifying: boolean;
  verificationError: Error | null;
  setupMFA: (method: string) => Promise<void>;
  verifyMFA: (request: MFAVerificationRequest) => Promise<boolean>;
  disableMFA: () => Promise<void>;
  regenerateBackupCodes: () => Promise<string[]>;
  addTrustedDevice: (deviceName: string, trustDays?: number) => Promise<void>;
  removeTrustedDevice: (deviceId: string) => Promise<void>;
  clearVerificationError: () => void;
}

const MFAContext = createContext<MFAContextValue | undefined>(undefined);

export interface MFAProviderProps {
  children: ReactNode;
  service?: Partial<{
    setupMFA: (method: string) => Promise<MFAConfiguration>;
    verifyMFA: MFAContextValue['verifyMFA'];
    disableMFA: MFAContextValue['disableMFA'];
    regenerateBackupCodes: MFAContextValue['regenerateBackupCodes'];
    addTrustedDevice: MFAContextValue['addTrustedDevice'];
    removeTrustedDevice: MFAContextValue['removeTrustedDevice'];
  }>;
  initialConfig?: MFAConfiguration | null;
  onMFAStatusChange?: (config: MFAConfiguration | null) => void;
}

/**
 * MFAProvider - Manages MFA configuration and verification
 */
export const MFAProvider: React.FC<MFAProviderProps> = ({
  children,
  service,
  initialConfig = null,
  onMFAStatusChange,
}) => {
  const [mfaConfig, setMfaConfig] = useState<MFAConfiguration | null>(initialConfig);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<Error | null>(null);

  const setupMFA = useCallback(
    async (method: string) => {
      setIsVerifying(true);
      setVerificationError(null);

      try {
        if (!service?.setupMFA) throw new Error('MFA setup unavailable');
        const newConfig = await service.setupMFA(method);
        if (!newConfig?.id) throw new Error('Invalid MFA configuration');
        setMfaConfig(newConfig);
        onMFAStatusChange?.(newConfig);
      } catch (error) {
        const err = error instanceof Error ? error : new Error('MFA setup failed');
        setVerificationError(err);
        throw err;
      } finally {
        setIsVerifying(false);
      }
    },
    [onMFAStatusChange, service]
  );

  const verifyMFA = useCallback(
    async (request: MFAVerificationRequest): Promise<boolean> => {
      setIsVerifying(true);
      setVerificationError(null);

      try {
        if (!service?.verifyMFA) throw new Error('MFA verification unavailable');
        return (await service.verifyMFA(request)) === true;
      } catch (error) {
        const err = error instanceof Error ? error : new Error('MFA verification failed');
        setVerificationError(err);
        throw err;
      } finally {
        setIsVerifying(false);
      }
    },
    [service]
  );

  const disableMFA = useCallback(async () => {
    setIsVerifying(true);
    setVerificationError(null);

    try {
      if (!service?.disableMFA) throw new Error('MFA disable unavailable');
      await service.disableMFA();
      setMfaConfig(null);
      onMFAStatusChange?.(null);
    } catch (error) {
      const err = error instanceof Error ? error : new Error('MFA disable failed');
      setVerificationError(err);
      throw err;
    } finally {
      setIsVerifying(false);
    }
  }, [onMFAStatusChange, service]);

  const regenerateBackupCodes = useCallback(async (): Promise<string[]> => {
    setIsVerifying(true);
    setVerificationError(null);

    try {
      if (!service?.regenerateBackupCodes) throw new Error('Backup codes unavailable');
      return await service.regenerateBackupCodes();
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Backup codes generation failed');
      setVerificationError(err);
      throw err;
    } finally {
      setIsVerifying(false);
    }
  }, [service]);

  const addTrustedDevice = useCallback(
    async (deviceName: string, trustDays?: number) => {
      setIsVerifying(true);
      setVerificationError(null);

      try {
        if (!service?.addTrustedDevice) throw new Error('Device registration unavailable');
        await service.addTrustedDevice(deviceName, trustDays);
      } catch (error) {
        const err = error instanceof Error ? error : new Error('Failed to trust device');
        setVerificationError(err);
        throw err;
      } finally {
        setIsVerifying(false);
      }
    },
    [service]
  );

  const removeTrustedDevice = useCallback(async (deviceId: string) => {
    setIsVerifying(true);
    setVerificationError(null);

    try {
      if (!service?.removeTrustedDevice) throw new Error('Device removal unavailable');
      await service.removeTrustedDevice(deviceId);
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to remove device');
      setVerificationError(err);
      throw err;
    } finally {
      setIsVerifying(false);
    }
  }, [service]);

  const clearVerificationError = useCallback(() => {
    setVerificationError(null);
  }, []);

  const value: MFAContextValue = {
    mfaConfig,
    isVerifying,
    verificationError,
    setupMFA,
    verifyMFA,
    disableMFA,
    regenerateBackupCodes,
    addTrustedDevice,
    removeTrustedDevice,
    clearVerificationError,
  };

  return <MFAContext.Provider value={value}>{children}</MFAContext.Provider>;
};

/**
 * useMFA - Hook to access MFA context
 */
export const useMFA = (): MFAContextValue => {
  const context = useContext(MFAContext);

  if (!context) {
    throw new Error('useMFA must be used within MFAProvider');
  }

  return context;
};

export default MFAProvider;
