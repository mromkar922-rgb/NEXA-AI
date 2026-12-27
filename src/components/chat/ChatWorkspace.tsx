import {
  AlertCircle,
  AudioLines,
  Check,
  ChevronDown,
  Copy,
  Menu,
  MessageSquarePlus,
  PanelLeftOpen,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TOOLS, getToolBySlug, type ToolDefinition } from '../../data/tools';
import { VOICE_LANGUAGE_MAP, type VoiceLanguageCode } from '../../data/voiceConfig';
import type { BackendStatus } from '../../hooks/useBackendStatus';
import { useChatStore } from '../../hooks/useChatStore';
import { usePageMeta } from '../../hooks/usePageMeta';
import type { NexaTheme } from '../../hooks/useTheme';
import {
  buildToolBadgeSummary,
  sliceHistoryForRegenerate,
  type ChatMessage,
} from '../../utils/chatLogic';
import { getDefaultOptions } from '../../utils/toolLogic';
import { stripMarkdownForSpeech } from '../../utils/voiceLogic';
import { NexaMark } from '../NexaLogo';
import { ToolIcon } from '../ToolIcon';
import { ChatComposer } from './ChatComposer';
import { ChatSidebar } from './ChatSidebar';
import { MarkdownMessage } from './MarkdownMessage';
import { VoiceModeOverlay } from './VoiceModeOverlay';

interface SpeechRecAlt {
  transcript: string;
}
interface SpeechRecInst {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: { length: number; [i: number]: { isFinal: boolean; [j: number]: SpeechRecAlt } } }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const STARTER_PROMPTS: Record<VoiceLanguageCode, { label: string; prompt: string; toolId?: string }[]> = {
  en: [
    { label: 'Draft a sharp email', prompt: 'Write a crisp follow-up email after a client product demo proposing two call times next week.', toolId: 'email-writer' },
    { label: 'Summarize dense notes', prompt: 'Summarize the three most practical habits for deep focus in short bullet points.', toolId: 'ai-text-summarizer' },
    { label: 'YouTube video titles', prompt: 'Give me 8 clear, clickable YouTube title ideas for a video on building personal finance habits.', toolId: 'youtube-title-generator' },
    { label: 'Rewrite clearly', prompt: 'Rewrite this concisely: Due to the fact that we are experiencing a high volume of messages, responses might take slightly longer than normal.', toolId: 'ai-text-rewriter' },
  ],
  hi: [
    { label: 'ईमेल ड्राफ्ट करें', prompt: 'क्लाइंट डेमो के बाद अगले हफ्ते कॉल के लिए एक विनम्र फॉलो-अप ईमेल लिखें।', toolId: 'email-writer' },
    { label: 'सारांश बनाएं', prompt: 'बेहतर फ़ोकस और समय प्रबंधन के 3 मुख्य नियम संक्षेप में बताएं।', toolId: 'ai-text-summarizer' },
    { label: 'YouTube टाइटल', prompt: 'पर्सनल फाइनेंस और बचत पर वीडियो के लिए 8 आकर्षक YouTube टाइटल सुझाएं।', toolId: 'youtube-title-generator' },
    { label: 'इंस्टाग्राम कैप्शन', prompt: 'एक नए कॉफ़ी शॉप लॉन्च के लिए क्रिएटिव इंस्टाग्राम कैप्शन लिखें।', toolId: 'social-media-caption-generator' },
  ],
  mr: [
    { label: 'ईमेल तयार करा', prompt: 'क्लायंट मीटिंगनंतर पुढील आठवड्याच्या कॉलसाठी नम्र फॉलो-अप ईमेल लिहा.', toolId: 'email-writer' },
    { label: 'थोडक्यात सारांश', prompt: 'कामावर लक्ष केंद्रित करण्याचे 3 प्रभावी उपाय थोडक्यात सांगा.', toolId: 'ai-text-summarizer' },
    { label: 'YouTube शीर्षके', prompt: 'वैयक्तिक आर्थिक नियोजनावरील व्हिडिओसाठी 8 आकर्षक YouTube शीर्षके सुचवा.', toolId: 'youtube-title-generator' },
    { label: 'सोशल मीडिया कॅप्शन', prompt: 'नवीन फोटोग्राफी कार्यशाळेसाठी आकर्षक इंस्टाग्राम कॅप्शन लिहा.', toolId: 'social-media-caption-generator' },
  ],
};

interface ChatWorkspaceProps {
  backendStatus: BackendStatus;
  theme: NexaTheme;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  initialToolSlug?: string | null;
  initialVoiceOpen?: boolean;
}

export function ChatWorkspace({
  backendStatus,
  theme,
  onToggleTheme,
  onNavigate,
  initialToolSlug = null,
  initialVoiceOpen = false,
}: ChatWorkspaceProps) {
  const initialTool = initialToolSlug ? getToolBySlug(initialToolSlug) ?? null : null;

  usePageMeta({
    title: initialTool
      ? initialTool.seoTitle
      : initialVoiceOpen
        ? 'NEXA Voice AI – Conversational Voice Assistant'
        : 'NEXA AI – Your AI Toolkit. One Smart Place.',
    description: initialTool
      ? initialTool.seoDescription
      : 'NEXA AI is a focused conversational AI workspace with real-time streaming chat, English/Hindi/Marathi voice mode, and seven built-in writing and productivity tools.',
    path: initialTool ? `/tools/${initialTool.slug}` : initialVoiceOpen ? '/voice-ai' : '/',
  });

  const {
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
  } = useChatStore(initialTool?.id ?? null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(initialVoiceOpen);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [toolOptionsMap, setToolOptionsMap] = useState<Record<string, Record<string, string>>>(() => {
    const map: Record<string, Record<string, string>> = {};
    for (const t of TOOLS) map[t.id] = getDefaultOptions(t);
    return map;
  });

  // Inline dictation state
  const [isDictating, setIsDictating] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const streamAbortRef = useRef<AbortController | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechTokenRef = useRef(0);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const modeMenuRef = useRef<HTMLDivElement | null>(null);
  const dictateRecRef = useRef<SpeechRecInst | null>(null);
  const dictateMediaRef = useRef<MediaRecorder | null>(null);
  const dictateStreamRef = useRef<MediaStream | null>(null);
  const dictateChunksRef = useRef<Blob[]>([]);

  const language: VoiceLanguageCode = activeConversation?.language ?? 'en';
  const activeTool: ToolDefinition | null = activeConversation?.toolId
    ? getToolBySlug(activeConversation.toolId) ?? null
    : null;
  const activeToolOptions = activeTool ? toolOptionsMap[activeTool.id] ?? getDefaultOptions(activeTool) : {};
  const messages = useMemo(() => activeConversation?.messages ?? [], [activeConversation?.messages]);
  const isEmpty = messages.length === 0;

  // Sync route-driven tool/voice props
  useEffect(() => {
    if (initialVoiceOpen) setVoiceOpen(true);
  }, [initialVoiceOpen]);

  useEffect(() => {
    if (initialTool && activeConversation && activeConversation.toolId !== initialTool.id && isEmpty) {
      setConversationTool(activeConversation.id, initialTool.id);
    }
  }, [initialTool, activeConversation, isEmpty, setConversationTool]);

  // Close mode dropdown on outside click
  useEffect(() => {
    if (!modeMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (modeMenuRef.current && !modeMenuRef.current.contains(e.target as Node)) {
        setModeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [modeMenuOpen]);

  // Cmd/Ctrl + K starts new chat cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        streamAbortRef.current?.abort();
        setIsStreaming(false);
        setStreamingMsgId(null);
        setErrorBanner(null);
        createNewChat(language, null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [createNewChat, language]);

  // Smart auto-scroll while streaming
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 180;
    if (nearBottom || isStreaming) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming]);

  const stopSpeechPlayback = useCallback(() => {
    speechTokenRef.current += 1;
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setSpeakingId(null);
  }, []);

  const stopDictation = useCallback(() => {
    if (dictateRecRef.current) {
      try {
        dictateRecRef.current.abort();
      } catch {
        // Ignore
      }
      dictateRecRef.current = null;
    }
    if (dictateMediaRef.current && dictateMediaRef.current.state !== 'inactive') {
      try {
        dictateMediaRef.current.stop();
      } catch {
        // Ignore
      }
    }
    if (dictateStreamRef.current) {
      for (const t of dictateStreamRef.current.getTracks()) t.stop();
      dictateStreamRef.current = null;
    }
    setIsDictating(false);
  }, []);

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
      stopSpeechPlayback();
      stopDictation();
    };
  }, [stopSpeechPlayback, stopDictation]);

  const stopGeneration = useCallback(() => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    setIsStreaming(false);
    setStreamingMsgId(null);
  }, []);

  const streamAnswer = useCallback(
    async (params: {
      conversationId: string;
      prompt: string;
      history: { role: 'user' | 'assistant'; text: string }[];
      tool: ToolDefinition | null;
      options: Record<string, string>;
      lang: VoiceLanguageCode;
    }) => {
      stopGeneration();
      stopSpeechPlayback();
      setErrorBanner(null);

      const assistantPlaceholder = appendMessage(params.conversationId, {
        role: 'assistant',
        text: '',
        toolId: params.tool?.id ?? null,
        language: params.lang,
      });

      const controller = new AbortController();
      streamAbortRef.current = controller;
      setIsStreaming(true);
      setStreamingMsgId(assistantPlaceholder.id);

      let accumulated = '';
      try {
        const res = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: params.prompt,
            history: params.history,
            language: 'auto',
            toolId: params.tool?.id ?? null,
            options: params.tool ? params.options : undefined,
          }),
        });

        if (!res.ok || !res.body) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          const errText = data.error || 'Unable to reach the AI backend right now.';
          updateMessageText(params.conversationId, assistantPlaceholder.id, errText, true);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvent of events) {
            const line = rawEvent.trim();
            if (!line.startsWith('data:')) continue;
            const payloadStr = line.slice(5).trim();
            if (!payloadStr) continue;
            try {
              const evt = JSON.parse(payloadStr) as {
                type?: string;
                text?: string;
                error?: string;
              };
              if (evt.type === 'delta' && evt.text) {
                accumulated += evt.text;
                updateMessageText(params.conversationId, assistantPlaceholder.id, accumulated, false);
              } else if (evt.type === 'error') {
                const msg = evt.error || 'The AI stream ended unexpectedly.';
                updateMessageText(
                  params.conversationId,
                  assistantPlaceholder.id,
                  accumulated ? `${accumulated}\n\n${msg}` : msg,
                  !accumulated,
                );
              }
            } catch {
              // Skip malformed frame
            }
          }
        }

        if (!accumulated.trim()) {
          updateMessageText(
            params.conversationId,
            assistantPlaceholder.id,
            'No response text was returned. Please try again.',
            true,
          );
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          if (!accumulated.trim()) {
            updateMessageText(params.conversationId, assistantPlaceholder.id, 'Response stopped.', true);
          }
          return;
        }
        updateMessageText(
          params.conversationId,
          assistantPlaceholder.id,
          'Connection error while streaming response. Please try again.',
          true,
        );
      } finally {
        if (streamAbortRef.current === controller) {
          streamAbortRef.current = null;
        }
        setIsStreaming(false);
        setStreamingMsgId(null);
      }
    },
    [appendMessage, stopGeneration, stopSpeechPlayback, updateMessageText],
  );

  const handleSend = useCallback(
    (overridePrompt?: string, overrideToolId?: string | null) => {
      if (!activeConversation || isStreaming) return;
      const text = (overridePrompt ?? input).trim();
      if (!text) return;

      const selectedTool =
        overrideToolId !== undefined
          ? overrideToolId
            ? getToolBySlug(overrideToolId) ?? null
            : null
          : activeTool;
      const selectedOptions = selectedTool
        ? toolOptionsMap[selectedTool.id] ?? getDefaultOptions(selectedTool)
        : {};

      if (overrideToolId !== undefined && activeConversation.toolId !== (selectedTool?.id ?? null)) {
        setConversationTool(activeConversation.id, selectedTool?.id ?? null);
      }

      const history = messages
        .filter((m) => !m.isError && m.text.trim())
        .map((m) => ({ role: m.role, text: m.text }));

      appendMessage(activeConversation.id, {
        role: 'user',
        text,
        toolId: selectedTool?.id ?? null,
        toolSummary: selectedTool ? buildToolBadgeSummary(selectedTool, selectedOptions) : undefined,
        source: 'text',
        language,
      });

      if (overridePrompt === undefined) setInput('');

      void streamAnswer({
        conversationId: activeConversation.id,
        prompt: text,
        history,
        tool: selectedTool,
        options: selectedOptions,
        lang: language,
      });
    },
    [
      activeConversation,
      activeTool,
      appendMessage,
      input,
      isStreaming,
      language,
      messages,
      setConversationTool,
      streamAnswer,
      toolOptionsMap,
    ],
  );

  const handleRegenerate = useCallback(() => {
    if (!activeConversation || isStreaming) return;
    const sliced = sliceHistoryForRegenerate(messages);
    if (!sliced) return;
    const tool = sliced.toolId ? getToolBySlug(sliced.toolId) ?? null : null;
    const opts = tool ? toolOptionsMap[tool.id] ?? getDefaultOptions(tool) : {};
    truncateMessagesFrom(activeConversation.id, sliced.truncateIndex);
    void streamAnswer({
      conversationId: activeConversation.id,
      prompt: sliced.prompt,
      history: sliced.history,
      tool,
      options: opts,
      lang: language,
    });
  }, [activeConversation, isStreaming, language, messages, streamAnswer, toolOptionsMap, truncateMessagesFrom]);

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setErrorBanner('Could not copy automatically. Please select and copy manually.');
    }
  };

  const handleSpeakMessage = async (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      stopSpeechPlayback();
      return;
    }
    stopSpeechPlayback();
    const token = speechTokenRef.current;
    const hasDevanagari = /[\u0900-\u097F]/.test(msg.text);
    const lang: VoiceLanguageCode = hasDevanagari
      ? msg.language === 'mr'
        ? 'mr'
        : 'hi'
      : 'en';
    setSpeakingId(msg.id);

    if (backendStatus.connected) {
      const controller = new AbortController();
      ttsAbortRef.current = controller;
      try {
        const res = await fetch('/api/voice/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ text: msg.text, language: lang }),
        });
        if (speechTokenRef.current !== token) return;
        if (res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            audioBase64?: string;
            mimeType?: string;
          };
          if (speechTokenRef.current !== token) return;
          if (data.audioBase64) {
            const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
            audioRef.current = audio;
            audio.onended = () => {
              audioRef.current = null;
              if (speechTokenRef.current === token) setSpeakingId(null);
            };
            audio.onerror = () => {
              audioRef.current = null;
              if (speechTokenRef.current === token) setSpeakingId(null);
            };
            await audio.play();
            return;
          }
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || speechTokenRef.current !== token) {
          return;
        }
      } finally {
        if (ttsAbortRef.current === controller) ttsAbortRef.current = null;
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const clean = stripMarkdownForSpeech(msg.text);
      if (clean && speechTokenRef.current === token) {
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = VOICE_LANGUAGE_MAP[lang].bcp47;
        u.onend = () => setSpeakingId(null);
        u.onerror = () => setSpeakingId(null);
        window.speechSynthesis.speak(u);
        return;
      }
    }
    setSpeakingId(null);
  };

  const toggleDictation = async () => {
    if (isDictating) {
      if (dictateRecRef.current) {
        try {
          dictateRecRef.current.stop();
        } catch {
          stopDictation();
        }
      } else if (dictateMediaRef.current && dictateMediaRef.current.state !== 'inactive') {
        dictateMediaRef.current.stop();
      } else {
        stopDictation();
      }
      return;
    }

    setErrorBanner(null);
    const SpeechCtor = (typeof window !== 'undefined'
      ? ((window as unknown as { SpeechRecognition?: new () => SpeechRecInst; webkitSpeechRecognition?: new () => SpeechRecInst }).SpeechRecognition ||
          (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecInst }).webkitSpeechRecognition)
      : null);

    if (SpeechCtor) {
      try {
        const rec = new SpeechCtor();
        rec.lang = VOICE_LANGUAGE_MAP[language].bcp47;
        rec.continuous = false;
        rec.interimResults = true;
        const base = input.trim() ? `${input.trim()} ` : '';
        rec.onresult = (e) => {
          let collected = '';
          for (let i = 0; i < e.results.length; i += 1) {
            collected += e.results[i][0]?.transcript || '';
          }
          setInput((base + collected).trim());
        };
        rec.onerror = (e) => {
          if (e.error !== 'aborted') {
            setErrorBanner('Microphone dictation stopped. Allow mic access or type directly.');
          }
        };
        rec.onend = () => {
          dictateRecRef.current = null;
          setIsDictating(false);
        };
        dictateRecRef.current = rec;
        setIsDictating(true);
        rec.start();
        return;
      } catch {
        dictateRecRef.current = null;
        setIsDictating(false);
      }
    }

    // Fallback: record audio and transcribe via server
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorBanner('Voice dictation is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      dictateStreamRef.current = stream;
      dictateChunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) dictateChunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        for (const t of stream.getTracks()) t.stop();
        dictateStreamRef.current = null;
        setIsDictating(false);
        const blob = new Blob(dictateChunksRef.current, { type: rec.mimeType || 'audio/webm' });
        dictateChunksRef.current = [];
        if (blob.size === 0) return;
        setIsTranscribing(true);
        try {
          const bytes = new Uint8Array(await blob.arrayBuffer());
          let bin = '';
          for (let i = 0; i < bytes.byteLength; i += 0x8000) {
            bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
          }
          const res = await fetch('/api/voice/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioBase64: btoa(bin), mimeType: blob.type || 'audio/webm', language }),
          });
          const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
          if (res.ok && data.text?.trim()) {
            setInput((prev) => (prev.trim() ? `${prev.trim()} ${data.text!.trim()}` : data.text!.trim()));
          } else {
            setErrorBanner(data.error || 'Could not transcribe audio.');
          }
        } catch {
          setErrorBanner('Network error while transcribing audio.');
        } finally {
          setIsTranscribing(false);
        }
      };
      dictateMediaRef.current = rec;
      setIsDictating(true);
      rec.start();
    } catch {
      setErrorBanner('Microphone permission was denied.');
      setIsDictating(false);
    }
  };

  const handleVoiceExchange = useCallback(
    (userText: string, assistantText: string) => {
      if (!activeConversation) return;
      appendMessage(activeConversation.id, {
        role: 'user',
        text: userText,
        source: 'voice',
        language,
      });
      appendMessage(activeConversation.id, {
        role: 'assistant',
        text: assistantText,
        source: 'voice',
        language,
      });
    },
    [activeConversation, appendMessage, language],
  );

  const handleSelectToolMode = (toolId: string | null) => {
    if (!activeConversation) return;
    setConversationTool(activeConversation.id, toolId);
    setModeMenuOpen(false);
  };

  const greetingText = activeTool
    ? activeTool.name
    : language === 'hi'
      ? 'आज क्या बनाना चाहते हैं?'
      : language === 'mr'
        ? 'आज काय तयार करायचे आहे?'
        : 'What are we crafting today?';

  const greetingSub = activeTool
    ? activeTool.description
    : language === 'hi'
      ? 'सवाल पूछें, किसी टूल मोड में स्विच करें, या बोलकर बात करें।'
      : language === 'mr'
        ? 'प्रश्न विचारा, टूल मोड निवडा, किंवा बोलून संवाद साधा.'
        : 'Ask anything, switch into any of seven writing tools, or speak live.';

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  return (
    <div
      className="flex h-dvh w-full overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Left sidebar */}
      {!sidebarCollapsed && (
        <ChatSidebar
          conversations={conversations}
          activeId={activeConversation?.id ?? ''}
          activeToolId={activeTool?.id ?? null}
          theme={theme}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onCollapseDesktop={() => setSidebarCollapsed(true)}
          onNewChat={() => {
            stopGeneration();
            stopSpeechPlayback();
            setErrorBanner(null);
            createNewChat(language, null);
          }}
          onSelectConversation={(id) => {
            stopGeneration();
            stopSpeechPlayback();
            setErrorBanner(null);
            selectConversation(id);
          }}
          onRenameConversation={renameConversation}
          onDeleteConversation={deleteConversation}
          onClearAllChats={clearAllChats}
          onSelectToolMode={handleSelectToolMode}
          onOpenVoiceMode={() => setVoiceOpen(true)}
          onToggleTheme={onToggleTheme}
          onNavigate={onNavigate}
        />
      )}

      {/* Mobile drawer when desktop sidebar is collapsed */}
      {sidebarCollapsed && (
        <div className="lg:hidden">
          <ChatSidebar
            conversations={conversations}
            activeId={activeConversation?.id ?? ''}
            activeToolId={activeTool?.id ?? null}
            theme={theme}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            onCollapseDesktop={() => setSidebarCollapsed(true)}
            onNewChat={() => {
              stopGeneration();
              stopSpeechPlayback();
              setErrorBanner(null);
              createNewChat(language, null);
            }}
            onSelectConversation={(id) => {
              stopGeneration();
              stopSpeechPlayback();
              setErrorBanner(null);
              selectConversation(id);
            }}
            onRenameConversation={renameConversation}
            onDeleteConversation={deleteConversation}
            onClearAllChats={clearAllChats}
            onSelectToolMode={handleSelectToolMode}
            onOpenVoiceMode={() => setVoiceOpen(true)}
            onToggleTheme={onToggleTheme}
            onNavigate={onNavigate}
          />
        </div>
      )}

      {/* Main chat stage */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Minimal sticky top header */}
        <header
          className="flex h-14 shrink-0 items-center justify-between gap-4 border-b px-3 sm:px-5"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile menu trigger */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg lg:hidden cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Desktop reopen trigger */}
            {sidebarCollapsed && (
              <div className="hidden items-center gap-1 lg:flex">
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(false)}
                  aria-label="Expand sidebar"
                  title="Expand sidebar"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopGeneration();
                    stopSpeechPlayback();
                    createNewChat(language, null);
                  }}
                  aria-label="New chat"
                  title="New chat"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer"
                  style={{ color: 'var(--accent-brass)' }}
                >
                  <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Mode selector dropdown */}
            <div ref={modeMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setModeMenuOpen((prev) => !prev)}
                aria-expanded={modeMenuOpen}
                className="inline-flex h-9 items-center gap-2 rounded-xl px-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                {activeTool && (
                  <ToolIcon
                    name={activeTool.iconName}
                    className="h-4 w-4"
                  />
                )}
                <span className="nexa-display">
                  {activeTool ? activeTool.shortName : 'NEXA Chat'}
                </span>
                <ChevronDown
                  className="h-3.5 w-3.5"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
              </button>

              {modeMenuOpen && (
                <div
                  role="menu"
                  className="absolute left-0 top-11 z-40 w-64 overflow-hidden rounded-2xl border p-1.5 shadow-2xl"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelectToolMode(null)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: !activeTool ? 'var(--bg-accent-soft)' : 'transparent',
                      color: !activeTool ? 'var(--accent-brass)' : 'var(--text-primary)',
                    }}
                  >
                    <span>NEXA Chat</span>
                    <span style={{ color: 'var(--text-muted)' }}>General AI</span>
                  </button>
                  <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
                  {TOOLS.map((tool) => {
                    const selected = activeTool?.id === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectToolMode(tool.id)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs cursor-pointer"
                        style={{
                          backgroundColor: selected ? 'var(--bg-accent-soft)' : 'transparent',
                          color: selected ? 'var(--accent-brass)' : 'var(--text-primary)',
                        }}
                      >
                        <ToolIcon name={tool.iconName} className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate font-medium">{tool.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setVoiceOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <AudioLines className="h-3.5 w-3.5" style={{ color: 'var(--accent-mint)' }} aria-hidden="true" />
              <span>Voice Mode</span>
            </button>
          </div>
        </header>

        {/* Scrollable chat body */}
        <main
          ref={scrollContainerRef}
          className={`nexa-scrollbar relative flex-1 overflow-y-auto ${isEmpty ? 'nexa-aura flex flex-col items-center justify-center' : ''}`}
        >
          {errorBanner && (
            <div className="mx-auto mt-4 w-full max-w-[780px] px-4">
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs"
                style={{
                  borderColor: 'var(--accent-danger)',
                  backgroundColor: 'var(--bg-danger-soft)',
                  color: 'var(--accent-danger)',
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {errorBanner}
                </span>
                <button
                  type="button"
                  onClick={() => setErrorBanner(null)}
                  aria-label="Dismiss error"
                  className="cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {isEmpty ? (
            /* Centered ChatGPT-style empty state with signature Fraunces display */
            <div className="mx-auto flex w-full max-w-[780px] flex-col items-center px-4 py-8 text-center sm:px-6">
              <NexaMark size={38} />
              <h1
                className="nexa-display mt-5 text-[clamp(1.9rem,3.6vw,2.75rem)] font-normal leading-[1.15]"
                style={{ color: 'var(--text-primary)' }}
              >
                {greetingText}
              </h1>
              <p
                className="mt-2.5 max-w-lg text-sm leading-relaxed sm:text-[15px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                {greetingSub}
              </p>

              {/* Centered composer on fresh chat */}
              <div className="mt-8 w-full text-left">
                <ChatComposer
                  value={input}
                  onChange={setInput}
                  onSubmit={() => handleSend()}
                  onStop={stopGeneration}
                  isStreaming={isStreaming}
                  isDictating={isDictating}
                  isTranscribing={isTranscribing}
                  onToggleDictation={() => void toggleDictation()}
                  onOpenVoiceMode={() => setVoiceOpen(true)}
                  activeTool={activeTool}
                  toolOptions={activeToolOptions}
                  onSelectTool={handleSelectToolMode}
                  onChangeToolOption={(optId, val) => {
                    if (!activeTool) return;
                    setToolOptionsMap((prev) => ({
                      ...prev,
                      [activeTool.id]: {
                        ...(prev[activeTool.id] ?? getDefaultOptions(activeTool)),
                        [optId]: val,
                      },
                    }));
                  }}
                  autoFocus
                />
              </div>

              {/* Clean starter actions */}
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {activeTool ? (
                  <button
                    type="button"
                    onClick={() => setInput(activeTool.sampleInput)}
                    className="rounded-full border px-4 py-2 text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Load example prompt
                  </button>
                ) : (
                  STARTER_PROMPTS[language].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleSend(item.prompt, item.toolId ?? null)}
                      className="rounded-full border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-accent)';
                        e.currentTarget.style.color = 'var(--text-primary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-subtle)';
                        e.currentTarget.style.color = 'var(--text-secondary)';
                      }}
                    >
                      {item.label}
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : (
            /* Active conversation thread */
            <div className="mx-auto w-full max-w-[780px] space-y-6 px-4 pb-8 pt-6 sm:px-6">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isThisStreaming = streamingMsgId === msg.id;
                const isLastAssistant = msg.id === lastAssistantId;

                if (isUser) {
                  return (
                    <div key={msg.id} className="nexa-msg-in flex flex-col items-end">
                      {msg.toolSummary && (
                        <p
                          className="mb-1.5 text-[11px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {msg.toolSummary}
                        </p>
                      )}
                      <div
                        className="max-w-[85%] rounded-3xl px-4.5 py-3 text-[15px] leading-relaxed whitespace-pre-wrap sm:max-w-[74%]"
                        style={{
                          backgroundColor: 'var(--bg-user-bubble)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="nexa-msg-in flex items-start gap-3.5">
                    <div className="mt-1 shrink-0">
                      <NexaMark size={26} />
                    </div>
                    <div className="min-w-0 flex-1">
                      {msg.isError ? (
                        <div
                          className="inline-flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm"
                          style={{
                            borderColor: 'var(--accent-danger)',
                            backgroundColor: 'var(--bg-danger-soft)',
                            color: 'var(--accent-danger)',
                          }}
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{msg.text}</span>
                        </div>
                      ) : (
                        <MarkdownMessage text={msg.text} streaming={isThisStreaming} />
                      )}

                      {!isThisStreaming && msg.text.trim() && (
                        <div
                          className="mt-2.5 flex items-center gap-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <button
                            type="button"
                            onClick={() => void handleCopyMessage(msg)}
                            aria-label="Copy response"
                            title="Copy response"
                            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11.5px] transition-colors cursor-pointer"
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = 'var(--text-primary)';
                              e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = 'var(--text-muted)';
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5" style={{ color: 'var(--accent-mint)' }} aria-hidden="true" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                Copy
                              </>
                            )}
                          </button>

                          {!msg.isError && (
                            <button
                              type="button"
                              onClick={() => void handleSpeakMessage(msg)}
                              aria-label={speakingId === msg.id ? 'Stop reading aloud' : 'Read aloud'}
                              title={speakingId === msg.id ? 'Stop speaking' : 'Read aloud'}
                              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11.5px] transition-colors cursor-pointer"
                              style={{
                                color: speakingId === msg.id ? 'var(--accent-brass)' : 'var(--text-muted)',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                              }}
                            >
                              {speakingId === msg.id ? (
                                <>
                                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                                  Stop
                                </>
                              ) : (
                                <>
                                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  Read
                                </>
                              )}
                            </button>
                          )}

                          {isLastAssistant && !isStreaming && (
                            <button
                              type="button"
                              onClick={handleRegenerate}
                              aria-label="Regenerate response"
                              title="Regenerate"
                              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11.5px] transition-colors cursor-pointer"
                              onMouseEnter={(e) => {
                                e.currentTarget.style.color = 'var(--text-primary)';
                                e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.color = 'var(--text-muted)';
                                e.currentTarget.style.backgroundColor = 'transparent';
                              }}
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              Regenerate
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>

        {/* Bottom anchored composer when conversation is active */}
        {!isEmpty && (
          <div className="shrink-0 px-4 pb-3 pt-2 sm:px-6">
            <div className="mx-auto max-w-[780px]">
              <ChatComposer
                value={input}
                onChange={setInput}
                onSubmit={() => handleSend()}
                onStop={stopGeneration}
                isStreaming={isStreaming}
                isDictating={isDictating}
                isTranscribing={isTranscribing}
                onToggleDictation={() => void toggleDictation()}
                onOpenVoiceMode={() => setVoiceOpen(true)}
                activeTool={activeTool}
                toolOptions={activeToolOptions}
                onSelectTool={handleSelectToolMode}
                onChangeToolOption={(optId, val) => {
                  if (!activeTool) return;
                  setToolOptionsMap((prev) => ({
                    ...prev,
                    [activeTool.id]: {
                      ...(prev[activeTool.id] ?? getDefaultOptions(activeTool)),
                      [optId]: val,
                    },
                  }));
                }}
              />
              <p
                className="mt-2 text-center text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                NEXA AI can make mistakes. Verify important details.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Full-stage live voice overlay */}
      <VoiceModeOverlay
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        language={language}
        onLanguageChange={(next) => {
          if (activeConversation) setConversationLanguage(activeConversation.id, next);
        }}
        backendConnected={backendStatus.connected}
        history={messages
          .filter((m) => !m.isError && m.text.trim())
          .map((m) => ({ role: m.role, text: m.text }))}
        onExchange={handleVoiceExchange}
      />
    </div>
  );
}
