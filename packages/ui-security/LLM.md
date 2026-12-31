# @waysnx/ui-security — AI Agent Guide

> **Part of the WaysNX UI Kit.** Full integration guide: see [`@waysnx/ui-kit` LLM.md](https://www.npmjs.com/package/@waysnx/ui-kit).

---

## ⭐ What this package does

Enterprise-grade security components — pre-built auth UIs, MFA flows, session management, and authorization gates. Use these instead of building login/auth forms from scratch.

---

## Package info

- **npm:** `@waysnx/ui-security` v1.0.1 (companion package — NOT included in `@waysnx/ui-kit` meta)
- **Install:** `npm install @waysnx/ui-security`
- **Deps:** `dompurify`
- **Peer deps:** `react >=18`, `react-dom >=18`, `@waysnx/ui-core`, `@waysnx/ui-feedback`, `@waysnx/ui-layout`, `@waysnx/ui-media`
- **CSS (required):** `import '@waysnx/ui-security/dist/index.css'`

---

## Providers

| Provider | Hook | Purpose |
|----------|------|---------|
| `AuthenticationProvider` | `useAuthentication` | Auth state, login/logout |
| `SessionProvider` | `useSession` | Session lifecycle |
| `AuthorizationProvider` | `useAuthorization` | Permissions/roles |
| `MFAProvider` | `useMFA` | Multi-factor auth state |

Additional hooks: `useAuth`, `useIdleDetection`, `usePasswordValidation`, `useSecureStorage`, `useBiometricAuth`, `useOTP`

`useSecureStorage` is a legacy browser storage hook. Its deprecated `encrypt`
option encodes Base64 and provides no encryption. Never use it for secrets.
`clear()` removes only the hook's key. Existing `ENC:` values remain readable.
The initial value is `defaultValue` until browser storage is read after mount.

`SessionProvider` calls `onIdleWarning` and `onSessionExpire` at most once per
idle cycle. Activity rearms the warning. Enforce actual session expiry on the server.

---

## Components by domain

### Authentication
`LoginForm`, `LoginCard`, `ChangePasswordForm`, `ForgotPasswordForm`

### Password
`PasswordInput`, `PasswordStrengthMeter`, `PasswordRequirements`, `PasswordGenerator`

### OTP
`OTPInput`, `OTPResendButton`, `OTPVerificationCard`

### Verification
`EmailVerificationCard`, `PhoneVerificationCard`, `DeviceVerificationDialog`, `VerificationStatus`

### Authorization gates
`PermissionGate`, `RoleGate`, `FeatureGate`, `ScopeGate`, `PolicyGate`, `AccessDenied`, `UnauthorizedPage`

### Session management
`SessionTimeoutDialog`, `SessionCountdown`, `IdleMonitor`, `ActiveSessions`, `ConcurrentSessionDialog`, `KeepAliveButton`

### Secure inputs
`SecureInput`, `SecureTextarea`, `SecureUploader`, `SecureDownloadButton`, `SecureClipboardButton`, `SensitiveText`, `MaskedInput`, `PINInput`

### MFA
`MFASetupWizard`, `MFAVerificationDialog`, `AuthenticatorQRCode`, `BackupCodesCard`, `TrustedDeviceSelector`, `MFAStatus`, `BiometricButton`, `SecurityKeyButton`

### Security dashboard
`SecurityBanner`, `SecurityAlert`, `SecurityStatusCard`, `SecurityScore`, `EncryptionBadge`, `PasswordAgeIndicator`, `RiskScoreBadge`, `SecurityHealthIndicator`

### Audit & logging
`AuditTimeline`, `AuditHistoryTable`, `LoginHistory`, `SecurityEventLog`, `ActivityFeed`

### Settings panels
`SecuritySettingsPanel`, `PasswordPolicyPanel`, `MFASettingsPanel`, `SessionPolicyPanel`, `TrustedDevicesPanel`, `PrivacySettingsPanel`, `SecurityLogsPanel`, `SecurityAlertsPanel`

### Captcha
`GoogleCaptcha`, `TurnstileCaptcha`, `HCaptcha`, `CaptchaContainer`

### SSO buttons
`GoogleLoginButton`, `MicrosoftLoginButton`, `GitHubLoginButton`, `OktaLoginButton`, `Auth0LoginButton`

---

## Key types

`User`, `Session`, `Permission`, `Role`, `AuthorizationContext`, `AuditEvent`, `LoginCredentials`, `PasswordPolicy`, `SecurityPolicy`, `RiskScore`, `TrustedDeviceInfo`, `AuthenticationResult`

---

## Authentication and access checks

Use `AuthenticationProvider authService={authService}` and provide `registerUser` for registration. Handle `MFA_REQUIRED` with the same provider’s `verifyMFA(code)`. Supply `MFAProvider service={service}` for standalone MFA operations.

SSO, biometric and security-key buttons require an application-provided `authenticate` callback. Use a server-verified result. Never synthesize a successful result in application code. See README.md for migration details.

Await permission and feature decisions. Include the resource and required policy fields in each request. Keep server-side access checks in place.

## Authentication service endpoints

Password reset, password update and logout require server endpoints `/auth/reset-password`, `/auth/update-password` and `/auth/logout` returning `{ success: true }`. Logout clears local state even on server failure and rejects on failure. Configure credentials and CSRF protection for cookie sessions. MFA login challenges require a session ID and a subsequent verified user response.

## CAPTCHA verification

`onVerify` returns an untrusted token. Require backend provider verification with a server-side secret and applicable hostname or action checks before granting access. Clear tokens on `onExpire` and `onError`. Never expose the secret in the client. A failed script load can be retried by remounting.

## HTML rendering

`sanitizeHTML` permits basic formatting. `EncryptionService.sanitizeHtml` also permits lists, underline and links with safe URLs. Its optional tag list can only narrow the supported set. Both remove inline styles and return an empty string when DOMPurify or the browser DOM is unavailable. Treat `sanitizeInput` as a text utility, never as an HTML sanitizer.
