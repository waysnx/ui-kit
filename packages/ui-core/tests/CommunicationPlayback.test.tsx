import React from 'react';
import { act, cleanup, fireEvent, render, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { VoiceMessage } from '../../ui-communication/src/components/VoiceMessage/VoiceMessage';
import { MessageBubble } from '../../ui-communication/src/components/MessageBubble/MessageBubble';
import { CommunicationProvider } from '../../ui-communication/src/providers/CommunicationProvider';
import { useMessages } from '../../ui-communication/src/hooks/useMessages';
import type { Message } from '../../ui-communication/src/types';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('uses audio events for playback and reports failures', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const onPlay = vi.fn(), onPause = vi.fn(), onError = vi.fn();
  const view = render(<VoiceMessage src="/voice.mp3" duration={20} onPlay={onPlay} onPause={onPause} onError={onError} />);
  const audio = view.container.querySelector('audio')!;
  fireEvent.click(view.getByRole('button', { name: 'Play' }));
  expect(play).toHaveBeenCalledOnce();
  fireEvent.playing(audio);
  expect(onPlay).toHaveBeenCalledOnce();
  fireEvent.pause(audio);
  expect(onPause).toHaveBeenCalledOnce();
  play.mockRejectedValueOnce(new Error('Playback blocked'));
  await act(async () => { fireEvent.click(view.getByRole('button', { name: 'Play' })); });
  expect(onError).toHaveBeenCalledWith(expect.any(Error));
  expect(view.getByRole('alert').textContent).toContain('blocked');
});

const message = (id: string, conversationId = 'c'): Message => ({
  id, conversationId, type: 'text', author: { id: 'u', name: 'User' }, content: id, status: 'sent', createdAt: new Date(),
});

it('renders audio attachments in voice message bubbles', () => {
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const user = { id: 'u', name: 'User' };
  const view = render(<MessageBubble currentUser={user} message={{ ...message('voice'), type: 'voice',
    attachments: [{ id: 'a', name: 'voice', type: 'audio', url: '/voice.mp3', duration: 10 }] }} />);
  expect(view.container.querySelector('audio')?.getAttribute('src')).toBe('/voice.mp3');
});

it('loads real older messages, deduplicates and stops at the last page', async () => {
  const loadMessages = vi.fn().mockResolvedValue({ messages: [message('old'), message('new')], hasMore: false });
  const config = { currentUser: { id: 'u', name: 'User' }, loadMessages };
  const { result } = renderHook(() => useMessages('c'), { wrapper: ({ children }) =>
    <CommunicationProvider config={config}>{children}</CommunicationProvider> });
  act(() => result.current.setMessages([message('new')]));
  await act(async () => { await result.current.loadMore(); });
  expect(loadMessages).toHaveBeenCalledWith('c', 'new', 50, expect.any(AbortSignal));
  expect(result.current.messages.map(item => item.id)).toEqual(['old', 'new']);
  expect(result.current.hasMore).toBe(false);
});

it('reports loading errors and allows retry without inventing messages', async () => {
  const loadMessages = vi.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ messages: [], hasMore: false });
  const config = { currentUser: { id: 'u', name: 'User' }, loadMessages };
  const { result } = renderHook(() => useMessages('c'), { wrapper: ({ children }) =>
    <CommunicationProvider config={config}>{children}</CommunicationProvider> });
  await act(async () => { await result.current.loadMore(); });
  expect(result.current.loadError?.message).toBe('offline');
  expect(result.current.hasMore).toBe(true);
  await act(async () => { await result.current.loadMore(); });
  expect(result.current.loadError).toBeNull();
  expect(result.current.hasMore).toBe(false);
});
