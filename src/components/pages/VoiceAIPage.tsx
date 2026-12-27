import {
  AlertCircle,
  Check,
  Copy,
  History,
  MessageSquarePlus,
  Play,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  VOICE_LANGUAGE_MAP,
  VOICE_LANGUAGES,
  type VoiceAssistantState,
  type VoiceLanguageCode,
  type VoiceMessage,
} from '../../data/voiceConfig';
import type { BackendStatus } from '../../hooks/useBackendStatus';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useVoiceHistory } from '../../hooks/useVoiceHistory';
import {
  computeWaveformBars,
  sanitizeHistoryForApi,
  stripMarkdownForSpeech,
  validateVoiceMessage,
} from '../../utils/voiceLogic';
import { StatusBanner } from '../StatusBanner';
import { VoiceMicButton } from '../voice/VoiceMicButton';
import { VoiceWaveform } from '../voice/VoiceWaveform';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const WAVE_BAR_COUNT = 18;
const IDLE_BARS = Array.from({ length: WAVE_BAR_COUNT }, () => 0.14);

interface VoiceAIPageProps {
  backendStatus: BackendStatus;
  onNavigate: (path: string) => void;
}

export function VoiceAIPage({ backendStatus, onNavigate }: VoiceAIPageProps) {
  usePageMeta({
    title: 'NEXA Voice AI – Conversational Voice Assistant',
    description:
      'Speak naturally in English, Hindi, or Marathi with NEXA Voice AI. Features animated waveform, live listening/thinking/speaking states, audio replay, and text fallback.',
    path: '/voice-ai',
  });

  const [language, setLanguage] = useState<VoiceLanguageCode>('en');
  const [voiceState, setVoiceState] = useState<VoiceAssistantState>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [waveformBars, setWaveformBars] = useState<number[]>(IDLE_BARS);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);

  const {
    conversations,
    activeConversation,
    createNewChat,
    selectConversation,
    appendMessage,
    deleteConversation,
    clearAllHistory,
  } = useVoiceHistory(language);

  const langConfig = VOICE_LANGUAGE_MAP[language];

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const finalTranscriptRef = useRef<string>('');
  const isMutedRef = useRef(isMuted);
  const abortControllerRef = useRef<AbortController | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const speechTokenRef = useRef(0);
  const isMountedRef = useRef(true);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const submitMessageRef = useRef<
    (text: string, source: 'voice' | 'text') => Promise<void>
  >(async () => {});

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const stopWaveformLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    setWaveformBars(IDLE_BARS);
  }, []);

  const stopSpeechPlayback = useCallback(() => {
    speechTokenRef.current += 1;
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
      audioElementRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancel error
      }
    }
    setSpeakingMessageId(null);
    setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore recorder stop errors
      }
    }
    mediaRecorderRef.current = null;
    stopWaveformLoop();
  }, [stopWaveformLoop]);

  // Cleanup everything on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
      stopRecognition();
      stopSpeechPlayback();
    };
  }, [stopRecognition, stopSpeechPlayback]);

  // Keep transcript scrolled neatly on new messages
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [activeConversation?.messages.length, voiceState]);

  const speakWithBrowserFallback = useCallback(
    (text: string, lang: VoiceLanguageCode, messageId: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setErrorBanner(
          'Text-to-speech playback is not supported in this browser.',
        );
        setVoiceState('idle');
        setSpeakingMessageId(null);
        return;
      }

      const cleaned = stripMarkdownForSpeech(text);
      if (!cleaned) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = VOICE_LANGUAGE_MAP[lang].bcp47;
      utterance.rate = 0.98;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const exactMatch = voices.find((v) =>
        v.lang.toLowerCase().startsWith(lang === 'hi' ? 'hi' : lang === 'mr' ? 'mr' : 'en'),
      );
      if (exactMatch) {
        utterance.voice = exactMatch;
      }

      setSpeakingMessageId(messageId);
      setVoiceState('speaking');

      utterance.onend = () => {
        setSpeakingMessageId(null);
        setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
      };
      utterance.onerror = () => {
        setSpeakingMessageId(null);
        setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
      };

      window.speechSynthesis.speak(utterance);
    },
    [],
  );

  const playAudioDataUrl = useCallback(
    (dataUrl: string, messageId: string, fallbackText: string, lang: VoiceLanguageCode) => {
      stopSpeechPlayback();
      const audio = new Audio(dataUrl);
      audioElementRef.current = audio;
      setSpeakingMessageId(messageId);
      setVoiceState('speaking');

      audio.onended = () => {
        audioElementRef.current = null;
        setSpeakingMessageId(null);
        setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
      };
      audio.onerror = () => {
        audioElementRef.current = null;
        speakWithBrowserFallback(fallbackText, lang, messageId);
      };
      audio.play().catch(() => {
        audioElementRef.current = null;
        speakWithBrowserFallback(fallbackText, lang, messageId);
      });
    },
    [speakWithBrowserFallback, stopSpeechPlayback],
  );

  const speakResponse = useCallback(
    async (message: VoiceMessage, forcePlay = false) => {
      if (isMutedRef.current && !forcePlay) return;
      if (message.role !== 'assistant' || !message.text.trim()) return;

      stopSpeechPlayback();
      const myToken = speechTokenRef.current;

      if (message.audioDataUrl) {
        playAudioDataUrl(message.audioDataUrl, message.id, message.text, message.language);
        return;
      }

      if (backendStatus.connected) {
        const controller = new AbortController();
        ttsAbortRef.current = controller;
        setSpeakingMessageId(message.id);
        setVoiceState('speaking');
        try {
          const res = await fetch('/api/voice/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              text: message.text,
              language: message.language,
            }),
          });
          if (speechTokenRef.current !== myToken || (!forcePlay && isMutedRef.current)) {
            return;
          }
          if (res.ok) {
            const data = (await res.json().catch(() => ({}))) as {
              audioBase64?: string;
              mimeType?: string;
            };
            if (speechTokenRef.current !== myToken || (!forcePlay && isMutedRef.current)) {
              return;
            }
            if (data.audioBase64) {
              const url = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
              playAudioDataUrl(url, message.id, message.text, message.language);
              return;
            }
          }
        } catch (err) {
          if (
            (err as { name?: string })?.name === 'AbortError' ||
            speechTokenRef.current !== myToken
          ) {
            return;
          }
          // Fall through to browser speech synthesis
        } finally {
          if (ttsAbortRef.current === controller) {
            ttsAbortRef.current = null;
          }
        }
      }

      if (speechTokenRef.current !== myToken || (!forcePlay && isMutedRef.current)) {
        return;
      }
      speakWithBrowserFallback(message.text, message.language, message.id);
    },
    [backendStatus.connected, playAudioDataUrl, speakWithBrowserFallback, stopSpeechPlayback],
  );

  const submitMessage = useCallback(
    async (rawText: string, source: 'voice' | 'text') => {
      const validation = validateVoiceMessage(rawText);
      if (!validation.valid) {
        setErrorBanner(validation.error || 'Please enter a message first.');
        return;
      }
      if (!activeConversation) return;

      stopSpeechPlayback();
      setErrorBanner(null);
      setInterimTranscript('');

      const targetConvId = activeConversation.id;
      const priorHistory = sanitizeHistoryForApi(activeConversation.messages);

      appendMessage(targetConvId, {
        role: 'user',
        text: validation.text,
        language,
        source,
      });

      if (source === 'text') {
        setTextInput('');
      }

      setVoiceState('thinking');
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await fetch('/api/voice/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            language,
            message: validation.text,
            history: priorHistory,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          code?: string;
          error?: string;
        };

        if (res.status === 503 || data.code === 'BACKEND_NOT_CONNECTED') {
          appendMessage(targetConvId, {
            role: 'notice',
            text:
              data.error ||
              'Voice AI backend is not connected yet. Connect a secure server-side Gemini API key to enable live AI replies and natural voice synthesis.',
            language,
          });
          setVoiceState('idle');
          return;
        }

        if (!res.ok || !data.reply) {
          setErrorBanner(
            data.error || 'Unable to generate a reply right now. Please try again.',
          );
          setVoiceState('idle');
          return;
        }

        const assistantMsg = appendMessage(targetConvId, {
          role: 'assistant',
          text: data.reply,
          language,
        });

        if (!isMutedRef.current) {
          await speakResponse(assistantMsg);
        } else {
          setVoiceState('idle');
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          setVoiceState('idle');
          return;
        }
        setErrorBanner(
          'Network error while reaching the NEXA Voice AI server. Check your connection and try again.',
        );
        setVoiceState('idle');
      }
    },
    [activeConversation, appendMessage, language, speakResponse, stopSpeechPlayback],
  );

  useEffect(() => {
    submitMessageRef.current = submitMessage;
  }, [submitMessage]);

  const startWaveformAnalyser = useCallback(
    async (stream: MediaStream) => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;

        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyser);
        audioCtxRef.current = ctx;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(dataArray);
          setWaveformBars(computeWaveformBars(dataArray, WAVE_BAR_COUNT));
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        // Keep calm fallback waveform if Web Audio context fails
      }
    },
    [],
  );

  const transcribeRecordedBlob = useCallback(
    async (blob: Blob) => {
      if (!backendStatus.connected) {
        setErrorBanner(
          'Live speech-to-text is unavailable in this browser without a connected Gemini backend. Please use Chrome/Edge or type your message below.',
        );
        setVoiceState('idle');
        return;
      }
      setVoiceState('thinking');
      try {
        const arrayBuffer = await blob.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        const chunkSize = 0x8000;
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i += chunkSize) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        const audioBase64 = btoa(binary);
        const res = await fetch('/api/voice/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64,
            mimeType: blob.type || 'audio/webm',
            language,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          text?: string;
          error?: string;
        };
        if (!res.ok) {
          setErrorBanner(data.error || 'Could not transcribe audio. Please try typing.');
          setVoiceState('idle');
          return;
        }
        if (data.text && data.text.trim()) {
          await submitMessageRef.current(data.text, 'voice');
        } else {
          setErrorBanner('No speech was detected. Please try speaking again.');
          setVoiceState('idle');
        }
      } catch {
        setErrorBanner('Network error while transcribing audio. Please try typing.');
        setVoiceState('idle');
      }
    },
    [backendStatus.connected, language],
  );

  const startListening = useCallback(async () => {
    setErrorBanner(null);
    setInterimTranscript('');
    finalTranscriptRef.current = '';

    // Always stop any active TTS playback when user interrupts to speak
    stopSpeechPlayback();

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorBanner(
        'Microphone access is not available in this browser or context. Use the text chat box below.',
      );
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = (err as { name?: string })?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setErrorBanner(
          'Microphone permission was denied. Allow microphone access in your browser settings, or type your message below.',
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setErrorBanner(
          'No microphone device was detected. Connect a microphone or use the text chat input below.',
        );
      } else {
        setErrorBanner(
          'Could not access your microphone. Please check device permissions or type your message below.',
        );
      }
      setVoiceState('idle');
      return;
    }

    if (!isMountedRef.current) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      return;
    }

    mediaStreamRef.current = stream;
    setVoiceState('listening');
    void startWaveformAnalyser(stream);

    const SpeechRecognition = getSpeechRecognitionCtor();
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.lang = VOICE_LANGUAGE_MAP[language].bcp47;
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event: SpeechRecognitionEventLike) => {
          let interim = '';
          let finalText = finalTranscriptRef.current;
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            const transcript = res[0]?.transcript || '';
            if (res.isFinal) {
              finalText += `${transcript} `;
            } else {
              interim += transcript;
            }
          }
          finalTranscriptRef.current = finalText;
          setInterimTranscript((finalText + interim).trim());
        };

        recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setErrorBanner(
              'Speech recognition permission was blocked. Please enable microphone access or use the text input below.',
            );
          } else if (event.error === 'no-speech') {
            setErrorBanner('No speech was heard. Tap the mic and try again.');
          } else if (event.error === 'network') {
            setErrorBanner(
              'Speech recognition hit a network issue. Try again or type your message below.',
            );
          } else if (event.error !== 'aborted') {
            setErrorBanner(
              'Speech recognition stopped unexpectedly. Please try again or type below.',
            );
          }
        };

        recognition.onend = () => {
          recognitionRef.current = null;
          stopWaveformLoop();
          const spoken = finalTranscriptRef.current.trim();
          finalTranscriptRef.current = '';
          setInterimTranscript('');
          if (spoken) {
            void submitMessageRef.current(spoken, 'voice');
          } else {
            setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
        return;
      } catch {
        recognitionRef.current = null;
        // Keep the active mediaStream alive so MediaRecorder fallback can reuse it.
      }
    }

    // Fallback: record audio for server-side Gemini transcription when SpeechRecognition is unavailable
    if (typeof MediaRecorder !== 'undefined') {
      recordedChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        recordedChunksRef.current = [];
        stopWaveformLoop();
        if (blob.size > 0) {
          void transcribeRecordedBlob(blob);
        } else {
          setVoiceState('idle');
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      return;
    }

    stopWaveformLoop();
    setVoiceState('idle');
    setErrorBanner(
      'Speech recording is not supported in this browser. Please use the text chat input below.',
    );
  }, [language, startWaveformAnalyser, stopSpeechPlayback, stopWaveformLoop, transcribeRecordedBlob]);

  const handleMicPress = () => {
    if (voiceState === 'listening') {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          stopRecognition();
          setVoiceState('idle');
        }
      } else if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      } else {
        stopRecognition();
        setVoiceState('idle');
      }
      return;
    }
    if (voiceState === 'speaking') {
      stopSpeechPlayback();
      void startListening();
      return;
    }
    if (voiceState === 'idle') {
      void startListening();
    }
  };

  const handleLanguageChange = (nextLang: VoiceLanguageCode) => {
    if (voiceState === 'listening') {
      stopRecognition();
      setVoiceState('idle');
    }
    if (voiceState === 'speaking') {
      stopSpeechPlayback();
    }
    setLanguage(nextLang);
    setErrorBanner(null);
  };

  const handleNewChat = () => {
    abortControllerRef.current?.abort();
    stopRecognition();
    stopSpeechPlayback();
    setInterimTranscript('');
    setErrorBanner(null);
    setVoiceState('idle');
    createNewChat(language);
    setHistoryDrawerOpen(false);
  };

  const handleCopyText = async (msg: VoiceMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setErrorBanner('Could not copy automatically. Please copy the text manually.');
    }
  };

  const stateLabel = useMemo(() => {
    if (voiceState === 'listening') return langConfig.listeningLabel;
    if (voiceState === 'thinking') return langConfig.thinkingLabel;
    if (voiceState === 'speaking') return langConfig.speakingLabel;
    return langConfig.readyLabel;
  }, [voiceState, langConfig]);

  const historyListContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 p-4">
        <h2 className="text-sm font-semibold text-slate-100">Conversations</h2>
        <button
          type="button"
          onClick={() => setHistoryDrawerOpen(false)}
          aria-label="Close conversation history"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-3">
        <button
          type="button"
          onClick={handleNewChat}
          className="nexa-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white cursor-pointer"
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          New Chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-3">
        <ul className="space-y-1">
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversation?.id;
            const userCount = conv.messages.filter((m) => m.role === 'user').length;
            return (
              <li
                key={conv.id}
                className={`group flex items-center justify-between gap-1 rounded-xl px-2.5 py-2 transition-colors ${
                  isActive
                    ? 'bg-violet-500/15 text-slate-100'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    selectConversation(conv.id);
                    setLanguage(conv.language);
                    setHistoryDrawerOpen(false);
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <p className="truncate text-sm font-medium">{conv.title}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {VOICE_LANGUAGE_MAP[conv.language].label} · {userCount}{' '}
                    {userCount === 1 ? 'prompt' : 'prompts'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => deleteConversation(conv.id, language)}
                  aria-label={`Delete conversation ${conv.title}`}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-80 transition-colors hover:bg-slate-900 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {conversations.length > 1 && (
        <div className="border-t border-slate-800/80 p-3">
          <button
            type="button"
            onClick={() => clearAllHistory(language)}
            className="w-full rounded-lg py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800/60 hover:text-rose-300 cursor-pointer"
          >
            Clear all history
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Subtle deep-space radial atmosphere behind Voice stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-16 -z-10 h-[520px]"
        style={{
          background:
            'radial-gradient(ellipse 55% 50% at 55% 18%, rgba(124,58,237,0.16) 0%, rgba(59,130,246,0.08) 45%, transparent 75%)',
        }}
      />

      {/* Breadcrumb & Page Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="text-xs text-slate-400">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="hover:text-slate-100"
            >
              Home
            </a>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="text-slate-200">NEXA Voice AI</span>
          </nav>
          <h1 className="mt-2 text-2xl font-bold text-slate-50 sm:text-3xl">
            NEXA Voice AI
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Speak naturally in English, Hindi, or Marathi and listen to responses.
          </p>
        </div>

        {/* Language & Audio Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Select conversation language"
            className="flex items-center gap-1 rounded-xl border border-slate-800/90 bg-[#0C1222] p-1"
          >
            {VOICE_LANGUAGES.map((opt) => {
              const active = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleLanguageChange(opt.code)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsMuted((prev) => {
                const next = !prev;
                if (next) stopSpeechPlayback();
                return next;
              });
            }}
            aria-pressed={isMuted}
            aria-label={isMuted ? 'Unmute voice replies' : 'Mute voice replies'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isMuted
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                : 'border-slate-800 bg-[#0C1222] text-slate-300 hover:border-violet-500/40 hover:text-slate-100'
            }`}
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isMuted ? 'Muted' : 'Sound on'}</span>
          </button>

          {voiceState === 'speaking' && (
            <button
              type="button"
              onClick={stopSpeechPlayback}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-medium text-rose-200 hover:bg-rose-500/20 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Stop speaking
            </button>
          )}

          <button
            type="button"
            onClick={() => setHistoryDrawerOpen(true)}
            aria-label="Open conversation history"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0C1222] px-3 text-xs font-medium text-slate-300 hover:border-violet-500/40 hover:text-slate-100 lg:hidden whitespace-nowrap shrink-0 cursor-pointer"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            History
          </button>
        </div>
      </div>

      <div className="mt-5">
        <StatusBanner status={backendStatus} />
      </div>

      {/* Main Conversational Layout */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Desktop History Sidebar */}
        <aside
          aria-label="Conversation history"
          className="nexa-card hidden h-[680px] overflow-hidden rounded-2xl lg:col-span-3 lg:flex lg:flex-col"
        >
          {historyListContent}
        </aside>

        {/* Mobile History Slide-over */}
        {historyDrawerOpen && (
          <div
            className="fixed inset-0 z-50 flex bg-[#04060D]/75 backdrop-blur-sm lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Conversation history"
            onClick={() => setHistoryDrawerOpen(false)}
          >
            <div
              className="h-full w-80 max-w-[85vw] border-r border-slate-800 bg-[#0A0F1E]"
              onClick={(e) => e.stopPropagation()}
            >
              {historyListContent}
            </div>
          </div>
        )}

        {/* Voice Stage + Transcript + Text Fallback */}
        <section
          aria-label="Voice conversation workspace"
          className="nexa-card flex min-h-[620px] flex-col overflow-hidden rounded-2xl lg:col-span-9 lg:h-[680px]"
        >
          {/* Orb & Live State Header */}
          <div className="flex flex-col items-center justify-center border-b border-slate-800/80 bg-[#070B17]/80 px-4 py-6 text-center">
            <VoiceMicButton
              state={voiceState}
              onClick={handleMicPress}
            />

            <div className="mt-3 w-full max-w-sm">
              <VoiceWaveform state={voiceState} bars={waveformBars} />
            </div>

            <p
              aria-live="polite"
              className={`mt-2 text-sm font-medium ${
                voiceState === 'listening'
                  ? 'text-violet-300'
                  : voiceState === 'speaking'
                    ? 'text-blue-300'
                    : voiceState === 'thinking'
                      ? 'text-indigo-300'
                      : 'text-slate-300'
              }`}
            >
              {stateLabel}
            </p>

            {interimTranscript ? (
              <p className="mt-1.5 max-w-lg text-sm italic text-slate-200">
                &ldquo;{interimTranscript}&rdquo;
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                {langConfig.speechHint} · {langConfig.micPermissionHint}
              </p>
            )}
          </div>

          {/* Error Banner */}
          {errorBanner && (
            <div
              role="alert"
              className="mx-4 mt-4 flex items-start justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-300"
                  aria-hidden="true"
                />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                aria-label="Dismiss error message"
                className="shrink-0 text-rose-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Conversation Transcript */}
          <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {(!activeConversation || activeConversation.messages.length === 0) ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <p className="text-sm font-medium text-slate-300">
                  Start speaking or choose a starter prompt
                </p>
                <div className="mt-4 flex max-w-2xl flex-wrap justify-center gap-2">
                  {langConfig.suggestions.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setTextInput(prompt)}
                      className="rounded-xl border border-slate-800 bg-[#060913]/80 px-3.5 py-2 text-xs text-slate-300 transition-colors hover:border-violet-500/45 hover:text-slate-100 cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ul className="space-y-4">
                {activeConversation.messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const isNotice = msg.role === 'notice';
                  const isSpeakingThis = speakingMessageId === msg.id;

                  return (
                    <li
                      key={msg.id}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                          isUser
                            ? 'bg-gradient-to-br from-violet-600/90 to-blue-600/90 text-white'
                            : isNotice
                              ? 'border border-violet-500/30 bg-violet-500/10 text-slate-200'
                              : 'border border-slate-800 bg-[#060913]/90 text-slate-100'
                        }`}
                      >
                        <p className="mb-1 text-[11px] font-medium opacity-75">
                          {isUser
                            ? msg.source === 'voice'
                              ? 'You · Voice'
                              : 'You · Text'
                            : isNotice
                              ? 'System notice · Backend not connected'
                              : `NEXA Voice AI · ${VOICE_LANGUAGE_MAP[msg.language].label}`}
                        </p>
                        <p className="whitespace-pre-wrap">{msg.text}</p>

                        {!isUser && !isNotice && (
                          <div className="mt-2.5 flex items-center gap-2 border-t border-slate-800/70 pt-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (isSpeakingThis) {
                                  stopSpeechPlayback();
                                } else {
                                  void speakResponse(msg, true);
                                }
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-300 hover:text-blue-200 cursor-pointer"
                            >
                              {isSpeakingThis ? (
                                <>
                                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                                  Stop
                                </>
                              ) : (
                                <>
                                  <Play className="h-3 w-3" aria-hidden="true" />
                                  Replay
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleCopyText(msg)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-100 cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3 w-3 text-blue-300" aria-hidden="true" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
                <div ref={transcriptEndRef} />
              </ul>
            )}
          </div>

          {/* Text Chat Fallback Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitMessage(textInput, 'text');
            }}
            className="border-t border-slate-800/80 bg-[#070B17]/90 p-3 sm:p-4"
          >
            <label htmlFor="voice-text-fallback" className="sr-only">
              Type a message to NEXA Voice AI
            </label>
            <div className="flex items-center gap-2">
              <input
                id="voice-text-fallback"
                type="text"
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  if (errorBanner) setErrorBanner(null);
                }}
                placeholder={langConfig.placeholder}
                disabled={voiceState === 'thinking'}
                className="nexa-input h-11 flex-1 rounded-xl px-4 text-sm text-slate-100 placeholder:text-slate-500 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={voiceState === 'thinking' || !textInput.trim()}
                aria-label="Send message"
                className="nexa-btn-primary inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
