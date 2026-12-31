import type { DiagnosticEvent, DiagnosticPrivacyConfig } from '../types';
import { byteLength, runSafely, safeStringify } from './utils';

/**
 * Privacy / redaction pipeline stage. Follows data-minimization by default:
 * a curated set of sensitive field names is always redacted, in addition to any
 * application-configured fields.
 */

const DEFAULT_SENSITIVE_FIELDS = [
  'password',
  'passwd',
  'pwd',
  'token',
  'accesstoken',
  'refreshtoken',
  'authorization',
  'auth',
  'cookie',
  'session',
  'secret',
  'apikey',
  'api_key',
  'creditcard',
  'cardnumber',
  'cvv',
  'cvc',
  'ssn',
  'securityanswer',
  'pin',
];

const REDACTED = '[REDACTED]';
const DEFAULT_MAX_PAYLOAD_BYTES = 64 * 1024; // 64 KB

function buildSensitiveSet(extra?: string[]): Set<string> {
  const set = new Set<string>(DEFAULT_SENSITIVE_FIELDS);
  if (extra) {
    for (const field of extra) {
      if (typeof field === 'string') set.add(field.toLowerCase());
    }
  }
  return set;
}

function isSensitiveKey(key: string, sensitive: Set<string>): boolean {
  const normalized = key.toLowerCase().replace(/[\s_-]/g, '');
  if (sensitive.has(key.toLowerCase())) return true;
  // Substring match against normalized sensitive tokens.
  for (const token of sensitive) {
    const normToken = token.replace(/[\s_-]/g, '');
    if (normToken.length >= 3 && normalized.includes(normToken)) return true;
  }
  return false;
}

/** Best-effort removal of common credentials and email addresses in free text. */
function redactText(value: string): string {
  return value
    .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9+/_=.-]+/gi, '$1 [REDACTED]')
    .replace(/\b(password|passwd|pwd|token|access[_-]?token|refresh[_-]?token|api[_-]?key|secret|authorization|session(?:id)?)\s*([=:])\s*["']?[^\s,;&"'<>]+/gi, '$1$2[REDACTED]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED]')
    .replace(/https?:\/\/[^\s<>"']+/gi, url => url.split(/[?#]/, 1)[0]);
}

/** Recursively redact sensitive keys within an arbitrary metadata object. */
function redactValue(
  value: unknown,
  sensitive: Set<string>,
  seen: WeakSet<object>,
  depth: number,
): unknown {
  if (depth > 8) return '[MaxDepth]';
  if (typeof value === 'string') return redactText(value);
  if (value === null || typeof value !== 'object') return value;

  if (seen.has(value as object)) return '[Circular]';
  seen.add(value as object);

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, sensitive, seen, depth + 1));
  }

  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (isSensitiveKey(key, sensitive)) {
      result[key] = REDACTED;
    } else {
      result[key] = redactValue(val, sensitive, seen, depth + 1);
    }
  }
  return result;
}

/**
 * Apply redaction, an optional application sanitizer, and payload-size limits to
 * an event's metadata. Always returns a new event object; never throws.
 */
export function applyPrivacy(
  event: DiagnosticEvent,
  config: DiagnosticPrivacyConfig = {},
): DiagnosticEvent {
  const sensitive = buildSensitiveSet(config.redactFields);
  let metadata = event.metadata;

  if (metadata && typeof metadata === 'object') {
    metadata = redactValue(metadata, sensitive, new WeakSet(), 0) as Record<
      string,
      unknown
    >;

    if (typeof config.sanitize === 'function') {
      runSafely(() => {
        const sanitized = config.sanitize!(metadata as Record<string, unknown>);
        if (sanitized && typeof sanitized === 'object') {
          metadata = sanitized;
        }
      });
    }
  }

  const next = redactValue({ ...event, metadata }, sensitive, new WeakSet(), 0) as DiagnosticEvent;
  if (next.route?.path) next.route = { ...next.route, path: next.route.path.split(/[?#]/, 1)[0] };
  // Fingerprints can contain raw stack/message text from before privacy processing.
  if (next.fingerprint) next.fingerprint = hashFingerprint(next.fingerprint);
  return enforcePayloadLimit(next, config.maxPayloadBytes ?? DEFAULT_MAX_PAYLOAD_BYTES);
}

function hashFingerprint(value: string): string {
  if (/^fp-[0-9a-f]{8}$/.test(value)) return value;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return 'fp-' + (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Enforce a maximum serialized size. Oversized metadata is dropped (with a
 * marker) and, if still too large, the stack is truncated.
 */
function enforcePayloadLimit(
  event: DiagnosticEvent,
  maxBytes: number,
): DiagnosticEvent {
  if (maxBytes <= 0) return event;

  let serialized = safeStringify(event);
  if (byteLength(serialized) <= maxBytes) return event;

  const trimmed: DiagnosticEvent = {
    ...event,
    metadata: { _truncated: true, _reason: 'payload-size-limit' },
  };

  serialized = safeStringify(trimmed);
  if (byteLength(serialized) <= maxBytes) return trimmed;

  if (trimmed.stack) {
    trimmed.stack = trimmed.stack.slice(0, 2000) + '\n[...stack truncated]';
  }
  return trimmed;
}
