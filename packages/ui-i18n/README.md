# @waysnx/ui-i18n

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide — TranslationProvider and locale management.

Internationalization (i18n) provider for WaysNX UI Kit — shared translation context across all packages.

## Installation

```bash
npm install @waysnx/ui-i18n
```

Requires `react` (>=18) as a peer dependency.

## Overview

`@waysnx/ui-i18n` is a functional library rather than a component catalog. It provides the shared translation context that WaysNX UI Kit packages use for localized text, exposing a provider, a hook, a higher-order component, and default and locale message packs.

## Exports

- `TranslationProvider` — supplies translation context to the tree
- `useTranslation` — hook to access translations
- `withTranslation` — higher-order component wrapper
- `defaultMessages` and locale packs: `esMessages`, `frMessages`, `arMessages`
- Message/config types: `TranslationProviderProps`, `AllMessages`, `TranslationMessages`, `TranslationConfig`, and per-package message types

See the documentation site for the complete, authoritative API reference.

## Shared installation

Install one compatible `@waysnx/ui-i18n` 1.x release (at least 1.1.0) at the application root. Libraries using translations declare it as a peer. Update those libraries together and use `npm ls @waysnx/ui-i18n` or `pnpm why @waysnx/ui-i18n` to check for incompatible nested versions.

Wrap the application once. Change both `locale` and `messages` when switching languages. The locale controls direction and locale metadata. Supply a message pack or overrides for translated text. Missing keys fall back to English. The core re-export and direct package import use the same context.

Compatible CommonJS and ES module builds share the React context identity. Provider values remain local to each tree. In development, a missing provider or multiple loaded entries can log a diagnostic.

## Usage

```tsx
import { TranslationProvider } from "@waysnx/ui-i18n";

export function App({ children }: { children: React.ReactNode }) {
  return <TranslationProvider>{children}</TranslationProvider>;
}
```

## Documentation

Full API reference: https://uikit.waysnx.tech
