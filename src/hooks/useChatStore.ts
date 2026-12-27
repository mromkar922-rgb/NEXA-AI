import { useCallback, useEffect, useState } from 'react';
import type { VoiceLanguageCode } from '../data/voiceConfig';
import {
  deriveChatTitle,
  type ChatConversation,
  type ChatMessage,
} from '../utils/chatLogic';

const STORAGE_KEY = 'nexa_chats_v2';
const LEGACY_VOICE_KEY = 'nexa_voice_conversations_v1';
const MAX_CHATS = 40;

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function makeEmptyChat(language: VoiceLanguageCode = 'en', toolId: string | null = null): ChatConversation {
  const now = new Date().toISOString();
  return {
    id: makeId('chat'),
    title: 'New chat',
    createdAt: now,
    updatedAt: now,
    toolId,
    language,
    messages: [],
  };
}

function loadStoredChats(): ChatConversation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        return parsed
          .filter(
            (c): c is ChatConversation =>
              Boolean(c) &&
              typeof c === 'object' &&
              typeof (c as ChatConversation).id === 'string' &&
              Array.isArray((c as ChatConversation).messages),
          )
          .slice(0, MAX_CHATS);
      }
    }

    // One-time import from prior Voice AI history so existing users keep their chats
    const legacyRaw = window.localStorage.getItem(LEGACY_VOICE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as unknown;
      if (Array.isArray(legacyParsed)) {
        return legacyParsed
          .filter(
            (c): c is { id: string; title?: string; createdAt?: string; updatedAt?: string; language?: VoiceLanguageCode; messages?: Array<{ id: string; role: string; text: string; createdAt?: string; source?: 'text' | 'voice'; language?: VoiceLanguageCode }> } =>
              Boolean(c) &&
              typeof c === 'object' &&
              typeof (c as { id?: unknown }).id === 'string' &&
              Array.isArray((c as { messages?: unknown }).messages),
          )
          .map((c) => {
            const messages: ChatMessage[] = (c.messages ?? [])
              .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
              .map((m) => ({
                id: m.id || makeId('msg'),
                role: m.role as 'user' | 'assistant',
                text: m.text,
                createdAt: m.createdAt || new Date().toISOString(),
                source: m.source,
                language: m.language,
              }));
            const migratedLang: VoiceLanguageCode =
              c.language === 'hi' || c.language === 'mr' ? c.language : 'en';
            return {
              id: c.id,
              title: c.title || deriveChatTitle(messages),
              createdAt: c.createdAt || new Date().toISOString(),
              updatedAt: c.updatedAt || new Date().toISOString(),
              toolId: null,
              language: migratedLang,
              messages,
            };
          })
          .filter((c) => c.messages.length > 0)
          .slice(0, MAX_CHATS);
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function useChatStore(initialToolId: string | null = null) {
  const [conversations, setConversations] = useState<ChatConversation[]>(() => {
    const loaded = loadStoredChats();
    if (loaded.length > 0 && !initialToolId) return loaded;
    if (initialToolId) {
      return [makeEmptyChat('en', initialToolId), ...loaded].slice(0, MAX_CHATS);
    }
    return [makeEmptyChat('en', null)];
  });

  const [activeId, setActiveId] = useState<string>(() => conversations[0]?.id ?? '');

  useEffect(() => {
    if (!activeId && conversations[0]) {
      setActiveId(conversations[0].id);
    } else if (activeId && !conversations.some((c) => c.id === activeId) && conversations[0]) {
      setActiveId(conversations[0].id);
    }
  }, [activeId, conversations]);

  useEffect(() => {
    try {
      // Only persist chats that have at least one message plus keep current empty slot minimal
      const toStore = conversations.filter((c) => c.messages.length > 0).slice(0, MAX_CHATS);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // Ignore quota or private mode issues
    }
  }, [conversations]);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? conversations[0];

  const createNewChat = useCallback((language: VoiceLanguageCode = 'en', toolId: string | null = null) => {
    const fresh = makeEmptyChat(language, toolId);
    setConversations((prev) => [fresh, ...prev.filter((c) => c.messages.length > 0)].slice(0, MAX_CHATS));
    setActiveId(fresh.id);
    return fresh.id;
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const setConversationTool = useCallback((conversationId: string, toolId: string | null) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, toolId } : c)),
    );
  }, []);

  const setConversationLanguage = useCallback((conversationId: string, language: VoiceLanguageCode) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, language } : c)),
    );
  }, []);

  const appendMessage = useCallback(
    (conversationId: string, msg: Omit<ChatMessage, 'id' | 'createdAt'>): ChatMessage => {
      const full: ChatMessage = {
        ...msg,
        id: makeId('msg'),
        createdAt: new Date().toISOString(),
      };
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== conversationId) return c;
          const nextMessages = [...c.messages, full];
          const hasUserTitle = c.messages.some((m) => m.role === 'user');
          return {
            ...c,
            updatedAt: full.createdAt,
            messages: nextMessages,
            title: hasUserTitle && c.title !== 'New chat' ? c.title : deriveChatTitle(nextMessages),
          };
        }),
      );
      return full;
    },
    [],
  );

  const updateMessageText = useCallback(
    (conversationId: string, messageId: string, text: string, isError = false) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== conversationId) return c;
          return {
            ...c,
            updatedAt: new Date().toISOString(),
            messages: c.messages.map((m) =>
              m.id === messageId ? { ...m, text, isError } : m,
            ),
          };
        }),
      );
    },
    [],
  );

  const truncateMessagesFrom = useCallback((conversationId: string, index: number) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== conversationId) return c;
        return {
          ...c,
          messages: c.messages.slice(0, index),
        };
      }),
    );
  }, []);

  const renameConversation = useCallback((id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: trimmed.slice(0, 64) } : c)),
    );
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (next.length === 0) {
          return [makeEmptyChat('en', null)];
        }
        return next;
      });
    },
    [],
  );

  const clearAllChats = useCallback(() => {
    const fresh = makeEmptyChat('en', null);
    setConversations([fresh]);
    setActiveId(fresh.id);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
    conversations,
    activeConversation,
    createNewChat,
    selectConversation,
    setConversationTool,
    setConversationLanguage,
    appendMessage,
    updateMessageText,
    truncateMessagesFrom,
    renameConversation,
    deleteConversation,
    clearAllChats,
  };
}
