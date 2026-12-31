import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDiagnostics } from '../../ui-diagnostics/src/core';
import { createMemoryReporter, composeReporters } from '../../ui-diagnostics/src/reporters/utilityReporters';
import { createHttpReporter } from '../../ui-diagnostics/src/reporters/httpReporter';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('diagnostics privacy and reporting', () => {
  it('redacts nested metadata, messages, route queries and hook additions', () => {
    const reporter = createMemoryReporter();
    const diagnostics = createDiagnostics({ reporter, beforeReport: event => ({
      ...event, metadata: { ...event.metadata, password: 'hook-secret' },
    }) });
    diagnostics.captureError(new Error('token=secret-value for user@example.com'), {
      route: { path: '/account?token=route-secret#fragment' },
      metadata: { nested: { apiKey: 'key-secret', note: 'Bearer abc123' } },
    });
    const output = JSON.stringify(reporter.events);
    for (const secret of ['secret-value', 'user@example.com', 'route-secret', 'key-secret', 'abc123', 'hook-secret']) {
      expect(output).not.toContain(secret);
    }
    expect(reporter.events[0].route?.path).toBe('/account');
    expect(reporter.events[0].fingerprint).toMatch(/^fp-[0-9a-f]{8}$/);
  });

  it('isolates rejected reporter promises', async () => {
    const next = vi.fn();
    const reporter = composeReporters({ report: async () => { throw Error('offline'); } }, { report: next });
    reporter.report({} as any);
    await Promise.resolve();
    expect(next).toHaveBeenCalled();
  });

  it('uses fetch for headers and reports HTTP failures', async () => {
    const fetch = vi.fn(async () => ({ ok: false, status: 503 }));
    vi.stubGlobal('fetch', fetch);
    const error = vi.fn();
    const reporter = createHttpReporter({ endpoint: '/diagnostics', headers: { Authorization: 'test' }, onError: error });
    reporter.report({} as any);
    await reporter.flush?.();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith(expect.any(Error));
  });
});
