# Phase 8 regression review

Scope follows the master roadmap's Phase 8. The findings below summarize the
implemented work and focused regression evidence. Later roadmap phases retain
their own acceptance criteria.

| Area | Disposition | Evidence / remaining risk |
| --- | --- | --- |
| Secure storage | Implemented | Scoped clear and SSR-safe reads; SecureStorage tests. Legacy Base64 is not encryption. |
| Session warnings | Implemented | SessionTimeout tests cover warning lifecycle. |
| CAPTCHA | Implemented | CaptchaLifecycle tests cover widget lifecycle. Server-side token verification remains the application's responsibility. |
| Authentication and authorization | Implemented | AuthenticationLifecycle tests; authorization must also be enforced by the server. |
| Dependencies | Updated | Workspace dependency changes in 8.4. A fresh registry-backed audit is still required in CI or locally. |
| Media scanners | Implemented | CameraScanner tests; native detection or an application decoder is required. |
| OCR and PDF | Integration supported | DocumentIntegrations tests; OCR requires a provider and PDF uses the browser viewer. |
| Dashboard and visualization exports | Implemented with limits | ExportRemediation tests; PNG/PDF/Excel dashboard exports require configured exporters. Visualization PDF is explicitly unavailable. |
| Communication and voice | Integration supported | CommunicationPlayback tests; message loading requires an application provider. |
| MapView | Integration supported | MapViewAdapter tests; a maps adapter is required. |
| Documentation and debounce | Implemented | DocumentationDebounce and MarkdownRenderer tests cover timing, stale search, rendering and Markdown. Planned documentation placeholders remain labelled as such. |

Focused regression run: 42 tests across 10 files passed, followed by the
MarkdownRenderer test. UI Docs build passed. Browser/device and real provider
integration checks remain consumer responsibilities. Full workspace,
multi-browser, release and WP1–WP16 reconciliation remain scheduled for later
roadmap phases.
