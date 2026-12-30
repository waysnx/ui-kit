import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor, act, renderHook } from '@testing-library/react';
import { AuthorizationService } from '../../ui-security/src/services/AuthorizationService';
import { MFAProvider, useMFA } from '../../ui-security/src/providers/MFAProvider';
import { AuthenticationProvider, useAuthentication } from '../../ui-security/src/providers/AuthenticationProvider';
import { useBiometricAuth } from '../../ui-security/src/hooks/useBiometricAuth';
import { BiometricButton } from '../../ui-security/src/components/MFA/BiometricButton';
import { SecurityKeyButton } from '../../ui-security/src/components/MFA/SecurityKeyButton';
import { GoogleLoginButton } from '../../ui-security/src/components/SSO/GoogleLoginButton';
import { MicrosoftLoginButton } from '../../ui-security/src/components/SSO/MicrosoftLoginButton';
import { GitHubLoginButton } from '../../ui-security/src/components/SSO/GitHubLoginButton';
import { OktaLoginButton } from '../../ui-security/src/components/SSO/OktaLoginButton';
import { Auth0LoginButton } from '../../ui-security/src/components/SSO/Auth0LoginButton';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const request = { userId: 'alice', permission: 'read', resource: 'invoice' };
const policy = {
  id: 'office', name: 'Office', effect: 'allow' as const, actions: ['read'], resources: ['invoice'],
  conditions: [{ field: 'office', operator: 'equals' as const, value: 'West' }],
};

it('checks each request including missing, inherited and mismatched fields', async () => {
  const service = new AuthorizationService();
  service.registerPolicy(policy);
  const check = async (context?: Record<string, unknown>) =>
    (await service.checkPermission({ ...request, context })).allowed;
  expect(await check()).toBe(false);
  expect(await check({ office: 'West' })).toBe(true);
  expect(await check({ office: 'East' })).toBe(false);
  expect(await check(Object.create({ office: 'West' }))).toBe(false);
  expect(await check()).toBe(false);
  expect(await check({ office: 'West' })).toBe(true);
  expect((await service.checkPermission({ ...request, resource: 'other', context: { office: 'West' } })).allowed).toBe(false);
});

it('denies a failed lookup and unknown operators', async () => {
  const service = new AuthorizationService();
  service.registerPolicy({ ...policy, conditions: [{ field: 'resource', operator: 'unknown' as never, value: 'invoice' }] });
  expect((await service.checkPermission(request)).allowed).toBe(false);
  vi.spyOn(service, 'getAuthorizationContext').mockRejectedValue(new Error('offline'));
  expect((await service.checkPermission(request)).allowed).toBe(false);
});

it('requires a current role and matching conditions, including after cache changes', async () => {
  const s = new AuthorizationService();
  const context = await s.getAuthorizationContext('alice');
  s.registerFeature({ id: 'f', name: 'f', key: 'f', enabled: true,
    audiences: [{ name: 'staff', type: 'role-based', roles: ['admin'] }],
    conditions: [{ field: 'organizationId', operator: 'equals', value: 'org' }] });
  expect(await s.isFeatureEnabled('f', 'alice', 'org')).toBe(false);
  s.setAuthorizationContext({ ...context, roles: ['admin'] });
  expect(await s.isFeatureEnabled('f', 'alice')).toBe(false);
  expect(await s.isFeatureEnabled('f', 'alice', 'other')).toBe(false);
  expect(await s.isFeatureEnabled('f', 'alice', 'org')).toBe(true);
  s.setAuthorizationContext(context);
  expect(await s.isFeatureEnabled('f', 'alice', 'org')).toBe(false);
});

const buttons = [GoogleLoginButton, MicrosoftLoginButton, GitHubLoginButton, OktaLoginButton, Auth0LoginButton, BiometricButton, SecurityKeyButton];
for (const Button of buttons) {
  it(Button.displayName + ' requires an explicit verified result', async () => {
    vi.stubGlobal('PublicKeyCredential', { isUserVerifyingPlatformAuthenticatorAvailable: async () => true });
    const onSuccess = vi.fn(), onError = vi.fn();
    const props = { clientId: 'app', domain: 'example.org', challenge: 'challenge',
      onSuccess, onError, onAuthSuccess: onSuccess, onAuthError: onError };
    const view = render(<Button {...props} />);
    const button = view.getByRole('button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    const authenticate = vi.fn().mockRejectedValueOnce(new Error('cancelled'))
      .mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce({ success: false })
      .mockResolvedValueOnce({ success: true, token: 'verified' });
    view.rerender(<Button {...props} authenticate={authenticate} />);
    for (let i = 1; i <= 3; i++) {
      fireEvent.click(button);
      await waitFor(() => expect(onError).toHaveBeenCalledTimes(i));
      expect(onSuccess).not.toHaveBeenCalled();
    }
    fireEvent.click(button);
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
  });
}

it('requires a real registration provider and binds MFA to the pending session', async () => {
  const user = { id: 'a', email: 'a@example.org' };
  const login = vi.fn().mockResolvedValue({ success: false, mfaRequired: true, details: { sessionId: 'pending' } });
  const verifyMFA = vi.fn().mockResolvedValueOnce({ success: false }).mockResolvedValueOnce({ success: true, user });
  const onAuthChange = vi.fn();
  const { result } = renderHook(useAuthentication, {
    wrapper: ({ children }) => <AuthenticationProvider authService={{ login, verifyMFA } as never}
      onAuthChange={onAuthChange}>{children}</AuthenticationProvider>,
  });
  await act(async () => {
    await expect(result.current.register(user.email, 'pass')).rejects.toThrow('unavailable');
    await expect(result.current.login(user.email, 'pass')).rejects.toThrow('MFA_REQUIRED');
    await expect(result.current.verifyMFA('bad')).rejects.toThrow();
    expect(onAuthChange).not.toHaveBeenCalled();
    await result.current.verifyMFA('valid');
  });
  expect(verifyMFA).toHaveBeenLastCalledWith('pending', { code: 'valid', method: 'totp' });
  expect(onAuthChange).toHaveBeenCalledTimes(1);
  expect(result.current.user?.id).toBe('a');
});

it('never generates local MFA credentials or accepts an unconfigured verification', async () => {
  const { result } = renderHook(useMFA, { wrapper: MFAProvider });
  await act(async () => {
    await expect(result.current.verifyMFA({ method: 'totp', code: '000000' })).rejects.toThrow('unavailable');
    await expect(result.current.regenerateBackupCodes()).rejects.toThrow('unavailable');
    await expect(result.current.disableMFA()).rejects.toThrow('unavailable');
  });
});

it('uses the configured MFA decision', async () => {
  const verifyMFA = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  const { result } = renderHook(useMFA, {
    wrapper: ({ children }) => <MFAProvider service={{ verifyMFA }}>{children}</MFAProvider>,
  });
  await act(async () => {
    expect(await result.current.verifyMFA({ method: 'totp', code: 'bad' })).toBe(false);
    expect(await result.current.verifyMFA({ method: 'totp', code: 'valid' })).toBe(true);
  });
});

it('biometric hardware availability alone cannot authenticate', async () => {
  vi.stubGlobal('PublicKeyCredential', { isUserVerifyingPlatformAuthenticatorAvailable: async () => true });
  const { result } = renderHook(() => useBiometricAuth());
  await act(async () => {
    expect((await result.current.authenticate()).success).toBe(false);
  });
});

it('does not restore authentication when a delayed login resolves after logout', async () => {
  let finish!: (value: unknown) => void;
  const login = () => new Promise(resolve => { finish = resolve; });
  const { result } = renderHook(useAuthentication, {
    wrapper: ({ children }) => <AuthenticationProvider authService={{ login } as never}>{children}</AuthenticationProvider>,
  });
  await act(async () => {
    const pending = result.current.login('a@example.org', 'pass');
    await result.current.logout();
    finish({ success: true, user: { id: 'alice' } });
    await expect(pending).rejects.toThrow('cancelled');
  });
  expect(result.current.isAuthenticated).toBe(false);
});

it('does not reuse a direct grant after revocation or override a matching deny', async () => {
  const service = new AuthorizationService();
  const initial = await service.getAuthorizationContext('alice');
  service.setAuthorizationContext({ ...initial, permissions: ['read'] });
  expect(await service.hasPermission('alice', 'read', 'invoice')).toBe(true);
  service.setAuthorizationContext(initial);
  expect(await service.hasPermission('alice', 'read', 'invoice')).toBe(false);
  service.registerPolicy({ ...policy, conditions: [] });
  service.registerPolicy({ ...policy, id: 'deny', effect: 'deny' });
  expect((await service.checkPermission(request)).allowed).toBe(false);
  expect((await service.checkPermission({ ...request, context: { office: 'West' } })).allowed).toBe(false);
  expect((await service.checkPermission({ ...request, context: { office: 'East' } })).allowed).toBe(true);
});

it('passes verified registration to the application once', async () => {
  const user = { id: 'a', email: 'a@example.org' };
  const registerUser = vi.fn().mockResolvedValue(user);
  const onAuthChange = vi.fn();
  const { result } = renderHook(useAuthentication, {
    wrapper: ({ children }) => <AuthenticationProvider authService={{} as never}
      registerUser={registerUser} onAuthChange={onAuthChange}>{children}</AuthenticationProvider>,
  });
  await act(async () => { await result.current.register(user.email, 'pass'); });
  expect(onAuthChange).toHaveBeenCalledTimes(1);
  expect(result.current.user).toEqual(user);
});
