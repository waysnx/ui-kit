import { useState, useCallback, useEffect, useRef } from 'react';
import { useCommunication } from '../providers';
import type { Message, Attachment } from '../types';

export interface UseMessagesReturn {
  messages: Message[];
  loading: boolean;
  hasMore: boolean;
  loadError: Error | null;
  sendMessage: (content: string, attachments?: Attachment[]) => void;
  editMessage: (id: string, content: string) => void;
  deleteMessage: (id: string) => void;
  reactToMessage: (id: string, emoji: string) => void;
  loadMore: () => Promise<void>;
  setMessages: (messages: Message[]) => void;
}

export function useMessages(conversationId?: string): UseMessagesReturn {
  const { currentUser, emit, config } = useCommunication();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(Boolean(conversationId && config.loadMessages));
  const [loadError, setLoadError] = useState<Error | null>(null);
  const request = useRef<AbortController | null>(null);
  const loaderAvailable = Boolean(config.loadMessages);

  useEffect(() => {
    setMessages([]);
    setLoading(false);
    setLoadError(null);
    setHasMore(Boolean(conversationId && loaderAvailable));
    return () => { request.current?.abort(); request.current = null; };
  }, [conversationId, loaderAvailable]);

  const sendMessage = useCallback((content: string, attachments?: Attachment[]) => {
    if (!content.trim() && (!attachments || attachments.length === 0)) return;

    const message: Message = {
      // Application-state identifier (not a DOM/aria id), so it uses a unique
      // random id rather than useId(). Prefers Web Crypto UUID with a
      // timestamp+random fallback for non-secure/older environments.
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `msg_${crypto.randomUUID()}`
          : `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      conversationId: conversationId || '',
      type: 'text',
      author: currentUser,
      content,
      attachments,
      reactions: [],
      mentions: [],
      status: 'sent',
      createdAt: new Date(),
    };

    setMessages((prev) => [...prev, message]);
    emit({ type: 'message.sent', payload: message, timestamp: new Date(), conversationId });
  }, [conversationId, currentUser, emit]);

  const editMessage = useCallback((id: string, content: string) => {
    setMessages((prev) =>
      prev.map((m) => m.id === id ? { ...m, content, edited: true, editedAt: new Date() } : m)
    );
    emit({ type: 'message.updated', payload: { id, content }, timestamp: new Date(), conversationId });
  }, [conversationId, emit]);

  const deleteMessage = useCallback((id: string) => {
    setMessages((prev) =>
      prev.map((m) => m.id === id ? { ...m, deletedAt: new Date() } : m)
    );
    emit({ type: 'message.deleted', payload: { id }, timestamp: new Date(), conversationId });
  }, [conversationId, emit]);

  const reactToMessage = useCallback((id: string, emoji: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const reactions = [...(m.reactions || [])];
        const existing = reactions.find((r) => r.emoji === emoji);
        if (existing) {
          const hasReacted = existing.users.some((u) => u.id === currentUser.id);
          if (hasReacted) {
            existing.users = existing.users.filter((u) => u.id !== currentUser.id);
            existing.count--;
            if (existing.count === 0) {
              return { ...m, reactions: reactions.filter((r) => r.emoji !== emoji) };
            }
          } else {
            existing.users.push(currentUser);
            existing.count++;
          }
        } else {
          reactions.push({ emoji, users: [currentUser], count: 1 });
        }
        return { ...m, reactions };
      })
    );
    emit({ type: 'message.reacted', payload: { id, emoji }, timestamp: new Date(), conversationId });
  }, [conversationId, currentUser, emit]);

  const loadMore = useCallback(async () => {
    if (!conversationId || !config.loadMessages || !hasMore || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setLoadError(null);
    try {
      const page = await config.loadMessages(conversationId, messages[0]?.id, config.messagePageSize ?? 50, controller.signal);
      if (controller.signal.aborted) return;
      setMessages(current => {
        const seen = new Set(current.map(message => message.id));
        const older = page.messages.filter(message => {
          if (message.conversationId !== conversationId || seen.has(message.id)) return false;
          seen.add(message.id);
          return true;
        });
        return [...older, ...current];
      });
      setHasMore(page.hasMore);
    } catch (reason) {
      if (!controller.signal.aborted) setLoadError(reason instanceof Error ? reason : new Error('Message loading failed.'));
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [conversationId, config.loadMessages, config.messagePageSize, hasMore, messages]);

  return { messages, loading, hasMore, loadError, sendMessage, editMessage, deleteMessage, reactToMessage, loadMore, setMessages };
}
