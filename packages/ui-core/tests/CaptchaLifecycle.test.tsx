import React, { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GoogleCaptcha } from '../../ui-security/src/components/Captcha/GoogleCaptcha';
import { HCaptcha } from '../../ui-security/src/components/Captcha/HCaptcha';
import { TurnstileCaptcha } from '../../ui-security/src/components/Captcha/TurnstileCaptcha';

const providers = [
  { name: 'google', global: 'grecaptcha', url: 'google.com/recaptcha/api.js', Component: GoogleCaptcha },
  { name: 'hcaptcha', global: 'hcaptcha', url: 'js.hcaptcha.com/1/api.js', Component: HCaptcha },
  { name: 'turnstile', global: 'turnstile', url: 'challenges.cloudflare.com/turnstile/v0/api.js', Component: TurnstileCaptcha },
] as const;

afterEach(() => {
  cleanup();
  document.querySelectorAll('script').forEach(script => {
    if (providers.some(provider => script.src.includes(provider.url))) script.remove();
  });
  vi.unstubAllGlobals();
});

describe.each(providers)('$name CAPTCHA lifecycle', ({ global, url, Component }) => {
  const script = () => Array.from(document.scripts).find(element => element.src.includes(url))!;

  it('shares loading, keeps callbacks current and cleans up each widget', async () => {
    const firstVerify = vi.fn();
    const latestVerify = vi.fn();
    const expire = vi.fn();
    const error = vi.fn();
    const api = { render: vi.fn().mockReturnValueOnce(1).mockReturnValueOnce(2), remove: vi.fn() };
    const first = render(<Component siteKey="key" onVerify={firstVerify} />);
    const second = render(<Component siteKey="key" />);
    expect(Array.from(document.scripts).filter(element => element.src.includes(url))).toHaveLength(1);
    vi.stubGlobal(global, api);
    fireEvent.load(script());
    await waitFor(() => expect(api.render).toHaveBeenCalledTimes(2));
    first.rerender(<Component siteKey="key" onVerify={latestVerify} onExpire={expire} onError={error} />);
    expect(api.render).toHaveBeenCalledTimes(2);
    const options = api.render.mock.calls[0][1] as Record<string, (...args: any[]) => void>;
    act(() => { options.callback('token'); options['expired-callback'](); options['error-callback'](); });
    expect(latestVerify).toHaveBeenCalledWith('token');
    expect(firstVerify).not.toHaveBeenCalled();
    expect(expire).toHaveBeenCalledOnce();
    expect(error).toHaveBeenCalledWith(expect.any(Error));
    first.unmount();
    expect(api.remove).toHaveBeenCalledWith(1);
    act(() => options.callback('stale'));
    expect(latestVerify).toHaveBeenCalledTimes(1);
    second.unmount();
    expect(api.remove).toHaveBeenCalledWith(2);
  });

  it('reports script failure and retries on a later mount', async () => {
    const onError = vi.fn();
    const first = render(<Component siteKey="key" onError={onError} />);
    const failed = script();
    fireEvent.error(failed);
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(Error)));
    expect(first.getByRole('alert')).toBeTruthy();
    first.unmount();
    const second = render(<Component siteKey="key" />);
    expect(script()).not.toBe(failed);
    const api = { render: vi.fn(() => 1), reset: vi.fn() };
    vi.stubGlobal(global, api);
    fireEvent.load(script());
    await waitFor(() => expect(api.render).toHaveBeenCalledOnce());
    second.unmount();
    expect(api.reset).toHaveBeenCalledWith(1);
  });

  it('ignores pending work after unmount and supports StrictMode', async () => {
    const api = { render: vi.fn(() => 1), remove: vi.fn() };
    const view = render(<StrictMode><Component siteKey="key" /></StrictMode>);
    const pending = script();
    view.unmount();
    vi.stubGlobal(global, api);
    fireEvent.load(pending);
    await act(async () => {});
    expect(api.render).not.toHaveBeenCalled();
    const next = render(<StrictMode><Component siteKey="key" /></StrictMode>);
    await waitFor(() => expect(api.render).toHaveBeenCalledOnce());
    next.unmount();
    expect(api.remove).toHaveBeenCalledWith(1);
  });
});
