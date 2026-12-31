import { afterEach, describe, expect, it, vi } from 'vitest';
import { announcementService } from '../../services/AnnouncementService';

afterEach(() => {
  announcementService.destroy();
  vi.useRealTimers();
});

describe('AnnouncementService', () => {
  it('uses valid live region attributes for alerts and subsequent messages', () => {
    vi.useFakeTimers();
    announcementService.announceAlert('Important');
    const region = document.querySelector('.wx-sr-announcements')!;
    expect(region.getAttribute('aria-live')).toBe('assertive');
    expect(region.getAttribute('role')).toBe('alert');
    vi.advanceTimersByTime(100);
    expect(region.textContent).toBe('Alert: Important');
    announcementService.announce('Ready');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.hasAttribute('role')).toBe(false);
  });

  it('cancels pending announcements on clear and destroy', () => {
    vi.useFakeTimers();
    announcementService.announce('Old');
    announcementService.clear();
    vi.runAllTimers();
    expect(document.querySelector('.wx-sr-announcements')?.textContent).toBe('');
    announcementService.announce('Later');
    announcementService.destroy();
    vi.runAllTimers();
    expect(document.querySelector('.wx-sr-announcements')).toBeNull();
  });

  it('keeps the latest pending announcement', () => {
    vi.useFakeTimers();
    announcementService.announce('First');
    announcementService.announce('Second');
    vi.runAllTimers();
    expect(document.querySelector('.wx-sr-announcements')?.textContent).toBe('Second');
  });
});
