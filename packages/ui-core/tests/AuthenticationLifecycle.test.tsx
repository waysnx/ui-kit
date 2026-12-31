import React from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AuthenticationService } from '../../ui-security/src/services/AuthenticationService';
import { AuthenticationProvider, useAuthentication } from '../../ui-security/src/providers/AuthenticationProvider';

afterEach(cleanup);

const config = {
  tokenExpiryMs: 3600000, refreshTokenExpiryMs: 86400000, maxLoginAttempts: 5, lockoutDurationMs: 60000,
  passwordPolicy: { minLength: 8, requireUppercase: false, requireLowercase: false,
    requireNumbers: false, requireSpecialChars: false },
};
const user = { id: 'alice', email: 'alice@example.org' };

it('handles a server MFA challenge before accepting an authenticated user', async () => {
  const post = vi.fn().mockResolvedValueOnce({ success: false, mfaRequired: true, sessionId: 'pending' })
    .mockResolvedValueOnce({ success: true, user, token: 'verified' });
  const service = new AuthenticationService({ post, get: vi.fn() }, config);
  const { result } = renderHook(useAuthentication, { wrapper: ({ children }) =>
    <AuthenticationProvider authService={service}>{children}</AuthenticationProvider> });
  await act(async () => {
    await expect(result.current.login(user.email, 'password')).rejects.toThrow('MFA_REQUIRED');
    expect(result.current.isAuthenticated).toBe(false);
    await result.current.verifyMFA('123456');
  });
  expect(post).toHaveBeenLastCalledWith('/auth/verify-mfa', { sessionId: 'pending', code: '123456', method: 'totp' });
  expect(result.current.user?.id).toBe('alice');
});

it('rejects unverified responses and sends password operations to the server', async () => {
  const post = vi.fn().mockResolvedValueOnce({ success: true }).mockResolvedValueOnce({ success: true })
    .mockResolvedValueOnce({ success: false });
  const service = new AuthenticationService({ post, get: vi.fn() }, config);
  const { result } = renderHook(useAuthentication, { wrapper: ({ children }) =>
    <AuthenticationProvider authService={service}>{children}</AuthenticationProvider> });
  await act(async () => {
    await result.current.resetPassword(user.email);
    await result.current.updatePassword('old', 'new-password');
    await expect(result.current.updatePassword('old', 'new-password')).rejects.toThrow('failed');
  });
  expect(post).toHaveBeenNthCalledWith(1, '/auth/reset-password', { email: user.email });
  expect(post).toHaveBeenNthCalledWith(2, '/auth/update-password', { oldPassword: 'old', newPassword: 'new-password' });
  post.mockResolvedValueOnce({ success: true });
  await expect(service.login({ email: user.email, password: 'password' })).rejects.toThrow();
});

it('clears local authentication and reports server logout failure', async () => {
  const post = vi.fn().mockResolvedValueOnce({ success: true, user, token: 'verified' })
    .mockRejectedValueOnce(new Error('offline'));
  const service = new AuthenticationService({ post, get: vi.fn() }, config);
  const { result } = renderHook(useAuthentication, { wrapper: ({ children }) =>
    <AuthenticationProvider authService={service}>{children}</AuthenticationProvider> });
  await act(async () => { await result.current.login(user.email, 'password'); });
  await act(async () => { await expect(result.current.logout()).rejects.toThrow('offline'); });
  expect(result.current.isAuthenticated).toBe(false);
  expect(post).toHaveBeenLastCalledWith('/auth/logout', { token: 'verified', sessionId: undefined });
});
