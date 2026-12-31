# @waysnx/ui-security

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide — authentication, authorization, and security utilities.

Security UI components from WaysNX — authentication, authorization, MFA, secure inputs, and session management.

## Browser storage compatibility

`useSecureStorage` stores one key in local or session storage. `clear()` and
`removeValue()` remove only that key. Existing `ENC:` values remain readable.
The deprecated `encrypt` option uses Base64 encoding, which provides no
confidentiality. Do not store credentials, tokens or other secrets using this
hook. Use an application-managed secure storage design for sensitive data.

The hook initially returns `defaultValue` during SSR and hydration, then reads
browser storage after mounting. Blocked storage is handled safely.

## Session timeout notifications

`SessionProvider` measures `warningTimeoutMs` and `idleTimeoutMs` from the last
activity. `onIdleWarning` fires once per idle cycle before expiration, and
`onSessionExpire` fires once when the idle timeout is reached. Activity or
`markActivity()` rearms the warning. If a delayed timer reaches expiration
first, only the expiration callback fires. The provider's timer is a UI
notification mechanism. Enforce session expiration on the server as well.

## Authentication provider migration

Login buttons no longer produce sample tokens. Supply an `authenticate` callback that performs the application’s sign-in flow and waits for server verification. Without it, the button is disabled. The provider owns cancellation and timeouts. Reject the promise or return `{ success: false }` on failure. Only an explicit `success: true` triggers the success callback.

```tsx
import { GoogleLoginButton } from '@waysnx/ui-security';

function SignIn({ clientId, signIn, refreshSession, showError }: {
  clientId: string;
  signIn: () => Promise<{ success: boolean }>;
  refreshSession: () => void;
  showError: (error: Error) => void;
}) {
  return <GoogleLoginButton clientId={clientId} authenticate={signIn}
    onSuccess={refreshSession} onError={showError} />;
}
```

- Google, GitHub and Microsoft require a client ID. Auth0 and Okta also require a domain. Configure the OAuth SDK in the application.
- `SecurityKeyButton` passes the server challenge to `authenticate`. `BiometricButton` passes the selected biometric type. Both retain `onAuthSuccess` and `onAuthError`. Pass a verification function to `useBiometricAuth(verify)` for the hook API.
- `AuthenticationProvider` uses `authService` for login. On `MFA_REQUIRED`, request a code and call `verifyMFA(code)` on the same provider. Registration requires `registerUser(email, password, username?)` returning a verified, signed-in user. For registration flows that require email confirmation, handle enrollment separately.
- `MFAProvider` accepts a partial `service` with setupMFA, verifyMFA, disableMFA, regenerateBackupCodes, addTrustedDevice and removeTrustedDevice. Missing operations reject. Verification must return the boolean `true` to pass.
- `AuthorizationService` checks each request against its current context. Provide explicit resource names or `["*"]` in policy resources. Pass condition fields in `checkPermission({ userId, permission, resource, context })`. A matching deny takes precedence. Role audiences require assigned roles and must also satisfy feature conditions. Enforce authorization independently on the server.

## Installation

```bash
npm install @waysnx/ui-security
```

Requires React and React DOM 18 or later. If upgrading, ensure your app provides the four shared UI peers. Install any missing peers and their prerequisites with compatible versions.

```bash
npm install @waysnx/ui-core@^1.3.0 @waysnx/ui-feedback@^1.1.0 @waysnx/ui-layout@^1.0.1 @waysnx/ui-media@^1.1.0
npm install @waysnx/ui-i18n@^1.1.0 react-datepicker@^8
```

If your bundler does not import package CSS automatically, include the stylesheet:

```ts
import "@waysnx/ui-security/dist/index.css";
```

## Overview

`@waysnx/ui-security` provides security-oriented UI organized by domain: authentication, authorization gates, multi-factor authentication, verification, secure inputs, session management, audit views, CAPTCHA, and SSO. Components are exported at the package root.

## Representative exports

- Authentication & password: `LoginForm`, `LoginCard`, `ChangePasswordForm`, `ForgotPasswordForm`, `PasswordInput`, `PasswordStrengthMeter`, `PasswordGenerator`, `PasswordRequirements`
- OTP & verification: `OTPInput`, `OTPVerificationCard`, `EmailVerificationCard`, `PhoneVerificationCard`
- Authorization gates: `RoleGate`, `PermissionGate`
- Secure inputs, MFA, audit, CAPTCHA, and SSO component families

See the documentation site for the complete, authoritative export and prop reference.

## Usage

```tsx
import { useState } from "react";
import { PasswordInput } from "@waysnx/ui-security";

export function Example() {
  const [password, setPassword] = useState("");
  return <PasswordInput value={password} onChange={setPassword} />;
}
```

## Documentation

Full component and API reference: https://uikit.waysnx.tech

## Authentication service endpoints

`AuthenticationProvider` delegates password reset and update to `AuthenticationService`. Configure the injected HTTP client to support `POST /auth/reset-password` with `{ email }`, `POST /auth/update-password` with `{ oldPassword, newPassword }`, and `POST /auth/logout` with `{ token, sessionId }`. These operations expect `{ success: true }` on success. For cookie sessions, configure credentials on the HTTP client and implement CSRF protection. The server must authenticate password changes, enforce password policy, prevent account enumeration on reset, and revoke sessions on logout. Local logout still occurs if server revocation fails, and the returned promise rejects so the application can handle the failure.

For MFA challenges, return `{ success: false, mfaRequired: true, sessionId }` from login. Complete the challenge through `verifyMFA` and return a successful response with a verified user. The application owns secure token handling and server-side enforcement.

## CAPTCHA verification

`CaptchaContainer` and the individual CAPTCHA components accept `onVerify`, `onExpire` and `onError`. Supply the provider's public site key. A verification token is untrusted until your backend submits it to the provider's verification endpoint using its server-side secret. Check the verification result and applicable hostname or action constraints before allowing the protected operation. Tokens expire and may be single-use. Clear the stored token on expiry or error and obtain a new one when needed. Never put the provider secret in client code.

The components share provider script loading and clean up widgets on unmount. A failed script load is reported through `onError` and can be retried by remounting the component. Backend verification must be implemented by the application.
## HTML rendering

`sanitizeHTML` permits basic formatting. `EncryptionService.sanitizeHtml` also permits lists, underline and links with safe URLs. Its optional tag list can only narrow the supported set. Both remove inline styles and return an empty string when DOMPurify or the browser DOM is unavailable. Treat `sanitizeInput` as a text utility, never as an HTML sanitizer.
