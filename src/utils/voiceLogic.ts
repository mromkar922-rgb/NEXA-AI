import {
  MAX_HISTORY_MESSAGES,
  MAX_VOICE_MESSAGE_CHARS,
  VOICE_LANGUAGE_MAP,
  type VoiceConversation,
  type VoiceLanguageCode,
  type VoiceMessage,
} from '../data/voiceConfig.ts';

export interface SanitizedChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export function normalizeVoiceLanguage(value: unknown): VoiceLanguageCode {
  if (value === 'hi' || value === 'mr' || value === 'en') {
    return value;
  }
  return 'en';
}

export function validateVoiceMessage(input: unknown): {
  valid: boolean;
  text: string;
  error?: string;
} {
  if (typeof input !== 'string') {
    return {
      valid: false,
      text: '',
      error: 'Please speak or type a message before sending.',
    };
  }
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      text: '',
      error: 'Please speak or type a message before sending.',
    };
  }
  if (trimmed.length > MAX_VOICE_MESSAGE_CHARS) {
    return {
      valid: false,
      text: trimmed,
      error: `Message must be ${MAX_VOICE_MESSAGE_CHARS.toLocaleString()} characters or fewer.`,
    };
  }
  return { valid: true, text: trimmed };
}

export function sanitizeHistoryForApi(rawHistory: unknown): SanitizedChatTurn[] {
  if (!Array.isArray(rawHistory)) {
    return [];
  }
  const result: SanitizedChatTurn[] = [];
  for (const item of rawHistory) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role === 'user' || role === 'assistant') && typeof text === 'string') {
      const cleaned = text.trim();
      if (cleaned) {
        result.push({
          role,
          text: cleaned.slice(0, MAX_VOICE_MESSAGE_CHARS),
        });
      }
    }
  }
  return result.slice(-MAX_HISTORY_MESSAGES);
}

export function buildVoiceSystemInstruction(language: VoiceLanguageCode): string {
  const langName =
    language === 'hi' ? 'Hindi (हिन्दी)' : language === 'mr' ? 'Marathi (मराठी)' : 'English';
  return [
    `You are NEXA Voice AI, a helpful, natural, conversational voice assistant.`,
    `Always mirror the exact language and script of the user's latest message (e.g., English in English, Hindi in Hindi, Hinglish in Hinglish, Marathi in Marathi); default to ${langName} only if the input is ambiguous.`,
    `Keep answers clear, concise, and natural when read aloud (usually 2 to 4 short sentences unless more detail is requested).`,
    `Avoid markdown tables, raw URLs, excessive bullet formatting, or emoji clutter so text-to-speech playback sounds smooth.`,
  ].join(' ');
}

export function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/#{1,6}\s+/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function deriveConversationTitle(
  messages: VoiceMessage[],
  language: VoiceLanguageCode,
): string {
  const firstUser = messages.find((m) => m.role === 'user' && m.text.trim());
  if (!firstUser) {
    if (language === 'hi') return 'नई बातचीत';
    if (language === 'mr') return 'नवीन संवाद';
    return 'New conversation';
  }
  const clean = firstUser.text.trim().replace(/\s+/g, ' ');
  return clean.length > 44 ? `${clean.slice(0, 41)}...` : clean;
}

export function createVoiceConversation(
  language: VoiceLanguageCode,
  id: string,
  nowIso = new Date().toISOString(),
): VoiceConversation {
  return {
    id,
    title: deriveConversationTitle([], language),
    language,
    createdAt: nowIso,
    updatedAt: nowIso,
    messages: [],
  };
}

export function getSpeechLocale(language: VoiceLanguageCode): string {
  return VOICE_LANGUAGE_MAP[language].bcp47;
}

export function computeWaveformBars(
  frequencyData: Uint8Array | ArrayLike<number>,
  barCount: number,
): number[] {
  const count = Math.max(1, Math.floor(barCount));
  if (!frequencyData || frequencyData.length === 0) {
    return Array.from({ length: count }, () => 0.14);
  }
  const binsPerBar = Math.max(1, Math.floor((frequencyData.length * 0.65) / count));
  const bars: number[] = [];
  for (let i = 0; i < count; i += 1) {
    let sum = 0;
    const start = i * binsPerBar;
    for (let j = 0; j < binsPerBar; j += 1) {
      const idx = Math.min(frequencyData.length - 1, start + j);
      sum += frequencyData[idx] ?? 0;
    }
    const avg = sum / binsPerBar / 255;
    const clamped = Math.max(0.14, Math.min(1, 0.14 + avg * 1.15));
    bars.push(Number(clamped.toFixed(3)));
  }
  return bars;
}
