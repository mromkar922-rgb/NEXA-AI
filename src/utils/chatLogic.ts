import type { ToolDefinition } from '../data/tools.ts';
import type { VoiceLanguageCode } from '../data/voiceConfig.ts';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  toolId?: string | null;
  toolSummary?: string;
  source?: 'text' | 'voice';
  language?: VoiceLanguageCode;
  isError?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  toolId: string | null;
  language: VoiceLanguageCode;
  messages: ChatMessage[];
}

export type DateBucketLabel = 'Today' | 'Yesterday' | 'Previous 7 days' | 'Earlier';

export interface ConversationGroup {
  label: DateBucketLabel;
  items: ChatConversation[];
}

export function deriveChatTitle(messages: ChatMessage[], fallback = 'New chat'): string {
  const firstUser = messages.find((m) => m.role === 'user' && m.text.trim());
  if (!firstUser) return fallback;
  const compact = firstUser.text.trim().replace(/\s+/g, ' ');
  return compact.length > 46 ? `${compact.slice(0, 43)}...` : compact;
}

export function groupConversationsByDate(
  conversations: ChatConversation[],
  nowMs = Date.now(),
): ConversationGroup[] {
  const now = new Date(nowMs);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const oneDay = 24 * 60 * 60 * 1000;
  const startOfYesterday = startOfToday - oneDay;
  const startOfWeek = startOfToday - 7 * oneDay;

  const buckets: Record<DateBucketLabel, ChatConversation[]> = {
    Today: [],
    Yesterday: [],
    'Previous 7 days': [],
    Earlier: [],
  };

  const sorted = [...conversations].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  for (const conv of sorted) {
    const ts = new Date(conv.updatedAt).getTime();
    if (!Number.isFinite(ts) || ts >= startOfToday) {
      buckets.Today.push(conv);
    } else if (ts >= startOfYesterday) {
      buckets.Yesterday.push(conv);
    } else if (ts >= startOfWeek) {
      buckets['Previous 7 days'].push(conv);
    } else {
      buckets.Earlier.push(conv);
    }
  }

  const order: DateBucketLabel[] = ['Today', 'Yesterday', 'Previous 7 days', 'Earlier'];
  return order
    .filter((label) => buckets[label].length > 0)
    .map((label) => ({ label, items: buckets[label] }));
}

export function filterConversations(
  conversations: ChatConversation[],
  query: string,
): ChatConversation[] {
  const q = query.trim().toLowerCase();
  if (!q) return conversations;
  return conversations.filter((conv) => {
    if (conv.title.toLowerCase().includes(q)) return true;
    return conv.messages.some((m) => m.text.toLowerCase().includes(q));
  });
}

export function buildToolBadgeSummary(
  tool: ToolDefinition,
  options: Record<string, string>,
): string {
  const labels = tool.options.map((opt) => {
    const val = options[opt.id] ?? opt.defaultValue;
    const found = opt.choices.find((c) => c.value === val);
    return found ? found.label : val;
  });
  return [tool.shortName, ...labels].join(' · ');
}

export function buildChatSystemInstruction(
  language?: VoiceLanguageCode | 'auto' | null,
  tool?: ToolDefinition | null,
  options?: Record<string, string>,
  voiceOptimized = false,
): string {
  const parts: string[] = [
    'You are NEXA AI, an intelligent, direct, and helpful conversational assistant.',
  ];

  if (tool) {
    parts.push(tool.systemInstruction);
    if (options && tool.options.length > 0) {
      const directives = tool.options.map((opt) => {
        const val = options[opt.id] ?? opt.defaultValue;
        const choice = opt.choices.find((c) => c.value === val);
        return `${opt.label}: ${choice ? choice.label : val}`;
      });
      parts.push(`Apply these requested settings: ${directives.join('; ')}.`);
    }
  } else {
    parts.push(
      'Give well-structured, accurate, practical answers. Use clean markdown (headings, bullet points, or fenced code blocks) when it improves clarity.',
    );
  }

  if (language === 'hi' || language === 'mr') {
    const langLabel = language === 'hi' ? 'Hindi (हिन्दी)' : 'Marathi (मराठी)';
    parts.push(
      `Always mirror the user's latest message language and script (defaulting to ${langLabel} if ambiguous).`,
    );
  } else {
    parts.push(
      'Automatically detect the language and script of the user’s latest message and reply in that exact same language and script (for example: English in English, Hindi in Hindi, Hinglish in Hinglish, Marathi in Marathi, Spanish in Spanish, etc.). Never switch languages unless the user asks.',
    );
  }

  if (voiceOptimized) {
    parts.push(
      'Keep replies concise and natural for spoken playback (2 to 4 short sentences) without markdown tables, raw URLs, or emoji clutter.',
    );
  }

  return parts.join(' ');
}

export function sliceHistoryForRegenerate(messages: ChatMessage[]): {
  prompt: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  truncateIndex: number;
  toolId?: string | null;
} | null {
  let lastUserIdx = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'user') {
      lastUserIdx = i;
      break;
    }
  }
  if (lastUserIdx === -1) return null;
  const userMsg = messages[lastUserIdx];
  const history = messages
    .slice(0, lastUserIdx)
    .filter((m) => !m.isError && m.text.trim())
    .map((m) => ({ role: m.role, text: m.text }));
  return {
    prompt: userMsg.text,
    history,
    truncateIndex: lastUserIdx + 1,
    toolId: userMsg.toolId,
  };
}

export function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export type MarkdownBlock =
  | { type: 'code'; language: string; content: string }
  | { type: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'hr' }
  | { type: 'paragraph'; text: string };

export function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const normalized = raw.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fenceMatch = line.match(/^```([a-zA-Z0-9_+#.-]*)\s*$/);
    if (fenceMatch) {
      const language = fenceMatch[1] || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].match(/^```\s*$/)) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: 'code', language, content: codeLines.join('\n') });
      continue;
    }

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: Math.min(4, headingMatch[1].length) as 1 | 2 | 3 | 4,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].match(/^```/) &&
      !lines[i].match(/^(#{1,4})\s+/) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join('\n') });
  }

  return blocks;
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string };

export function parseInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern =
    /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|(?<!\*)\*[^*\n]+\*(?!\*))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const segment = match[0];
    if (segment.startsWith('`') && segment.endsWith('`')) {
      tokens.push({ type: 'code', value: segment.slice(1, -1) });
    } else if (segment.startsWith('**') && segment.endsWith('**')) {
      tokens.push({ type: 'bold', value: segment.slice(2, -2) });
    } else if (segment.startsWith('*') && segment.endsWith('*')) {
      tokens.push({ type: 'italic', value: segment.slice(1, -1) });
    } else if (segment.startsWith('[')) {
      const linkMatch = segment.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeUrl(linkMatch[2].trim())) {
        tokens.push({ type: 'link', label: linkMatch[1], href: linkMatch[2].trim() });
      } else {
        tokens.push({ type: 'text', value: segment });
      }
    } else {
      tokens.push({ type: 'text', value: segment });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return tokens;
}
