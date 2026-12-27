import { useCallback, useEffect, useState } from 'react';
import {
  MAX_STORED_CONVERSATIONS,
  type VoiceConversation,
  type VoiceLanguageCode,
  type VoiceMessage,
} from '../data/voiceConfig';
import {
  createVoiceConversation,
  deriveConversationTitle,
} from '../utils/voiceLogic';

const STORAGE_KEY = 'nexa_voice_conversations_v1';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function loadConversations(): VoiceConversation[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c): c is VoiceConversation =>
          Boolean(c) &&
          typeof c === 'object' &&
          typeof (c as VoiceConversation).id === 'string' &&
          Array.isArray((c as VoiceConversation).messages),
      )
      .slice(0, MAX_STORED_CONVERSATIONS);
  } catch {
    return [];
  }
}

export function useVoiceHistory(defaultLanguage: VoiceLanguageCode) {
  const [conversations, setConversations] = useState<VoiceConversation[]>(() => {
    const existing = loadConversations();
    if (existing.length > 0) return existing;
    return [createVoiceConversation(defaultLanguage, makeId('conv'))];
  });

  const [activeId, setActiveId] = useState<string>(() => {
    const existing = loadConversations();
    return existing[0]?.id ?? '';
  });

  // Sync activeId if initially empty
  useEffect(() => {
    if (!activeId && conversations[0]) {
      setActiveId(conversations[0].id);
    } else if (activeId && !conversations.some((c) => c.id === activeId) && conversations[0]) {
      setActiveId(conversations[0].id);
    }
  }, [activeId, conversations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(conversations.slice(0, MAX_STORED_CONVERSATIONS)),
      );
    } catch {
      // Ignore storage quota or private-mode failures
    }
  }, [conversations]);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? conversations[0];

  const createNewChat = useCallback((language: VoiceLanguageCode) => {
    const fresh = createVoiceConversation(language, makeId('conv'));
    setConversations((prev) => [fresh, ...prev].slice(0, MAX_STORED_CONVERSATIONS));
    setActiveId(fresh.id);
    return fresh.id;
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const appendMessage = useCallback(
    (
      conversationId: string,
      message: Omit<VoiceMessage, 'id' | 'createdAt'>,
    ): VoiceMessage => {
      const fullMessage: VoiceMessage = {
        ...message,
        id: makeId('msg'),
        createdAt: new Date().toISOString(),
      };
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          const nextMessages = [...conv.messages, fullMessage];
          return {
            ...conv,
            language: message.language,
            updatedAt: fullMessage.createdAt,
            messages: nextMessages,
            title:
              conv.messages.some((m) => m.role === 'user')
                ? conv.title
                : deriveConversationTitle(nextMessages, message.language),
          };
        }),
      );
      return fullMessage;
    },
    [],
  );

  const deleteConversation = useCallback(
    (id: string, fallbackLanguage: VoiceLanguageCode) => {
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        if (remaining.length === 0) {
          const fresh = createVoiceConversation(fallbackLanguage, makeId('conv'));
          setActiveId(fresh.id);
          return [fresh];
        }
        if (id === activeId) {
          setActiveId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeId],
  );

  const clearAllHistory = useCallback((language: VoiceLanguageCode) => {
    const fresh = createVoiceConversation(language, makeId('conv'));
    setConversations([fresh]);
    setActiveId(fresh.id);
  }, []);

  return {
    conversations,
    activeConversation,
    createNewChat,
    selectConversation,
    appendMessage,
    deleteConversation,
    clearAllHistory,
  };
}
