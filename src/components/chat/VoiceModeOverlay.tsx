import {
  AlertCircle,
  Mic,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  VOICE_LANGUAGE_MAP,
  VOICE_LANGUAGES,
  type VoiceAssistantState,
  type VoiceLanguageCode,
} from '../../data/voiceConfig';
import {
  computeWaveformBars,
  stripMarkdownForSpeech,
} from '../../utils/voiceLogic';

interface SpeechRecognitionAlt {
  transcript: string;
}
interface SpeechRecognitionRes {
  isFinal: boolean;
  length: number;
  [idx: number]: SpeechRecognitionAlt;
}
interface SpeechRecognitionEvt {
  resultIndex: number;
  results: { length: number; [idx: number]: SpeechRecognitionRes };
}
interface SpeechRecognitionErrEvt {
  error: string;
}
interface SpeechRecognitionInst {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEvt) => void) | null;
  onerror: ((e: SpeechRecognitionErrEvt) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechCtor(): (new () => SpeechRecognitionInst) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInst;
    webkitSpeechRecognition?: new () => SpeechRecognitionInst;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const BAR_COUNT = 22;
const IDLE_BARS = Array.from({ length: BAR_COUNT }, () => 0.14);

interface VoiceModeOverlayProps {
  open: boolean;
  onClose: () => void;
  language: VoiceLanguageCode;
  onLanguageChange: (lang: VoiceLanguageCode) => void;
  backendConnected: boolean;
  history: { role: 'user' | 'assistant'; text: string }[];
  onExchange: (userText: string, assistantText: string) => void;
}

export function VoiceModeOverlay({
  open,
  onClose,
  language,
  onLanguageChange,
  backendConnected,
  history,
  onExchange,
}: VoiceModeOverlayProps) {
  const [state, setState] = useState<VoiceAssistantState>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [caption, setCaption] = useState('');
  const [replyCaption, setReplyCaption] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bars, setBars] = useState<number[]>(IDLE_BARS);

  const langCfg = VOICE_LANGUAGE_MAP[language];
  const historyRef = useRef(history);
  const mutedRef = useRef(isMuted);
  const mountedRef = useRef(true);
  const recognitionRef = useRef<SpeechRecognitionInst | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const chatAbortRef = useRef<AbortController | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const speechTokenRef = useRef(0);
  const finalTextRef = useRef('');

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    mutedRef.current = isMuted;
  }, [isMuted]);

  const stopAnalyser = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    setBars(IDLE_BARS);
  }, []);

  const stopSpeech = useCallback(() => {
    speechTokenRef.current += 1;
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setState((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    recorderRef.current = null;
    stopAnalyser();
  }, [stopAnalyser]);

  const cleanupAll = useCallback(() => {
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    stopListening();
    stopSpeech();
    setState('idle');
    setCaption('');
  }, [stopListening, stopSpeech]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupAll();
    };
  }, [cleanupAll]);

  useEffect(() => {
    if (!open) {
      cleanupAll();
      setErrorMsg(null);
      setReplyCaption('');
    }
  }, [open, cleanupAll]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const speakFallback = useCallback((text: string, lang: VoiceLanguageCode, token: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setState('idle');
      return;
    }
    if (speechTokenRef.current !== token || mutedRef.current) return;
    const cleaned = stripMarkdownForSpeech(text);
    if (!cleaned) {
      setState('idle');
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(cleaned);
    u.lang = VOICE_LANGUAGE_MAP[lang].bcp47;
    u.rate = 0.98;
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
    if (match) u.voice = match;
    setState('speaking');
    u.onend = () => {
      if (speechTokenRef.current === token) setState('idle');
    };
    u.onerror = () => {
      if (speechTokenRef.current === token) setState('idle');
    };
    window.speechSynthesis.speak(u);
  }, []);

  const speakText = useCallback(
    async (text: string, lang: VoiceLanguageCode) => {
      if (mutedRef.current) {
        setState('idle');
        return;
      }
      stopSpeech();
      const token = speechTokenRef.current;

      if (backendConnected) {
        const controller = new AbortController();
        ttsAbortRef.current = controller;
        setState('speaking');
        try {
          const res = await fetch('/api/voice/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({ text, language: lang }),
          });
          if (speechTokenRef.current !== token || mutedRef.current) return;
          if (res.ok) {
            const data = (await res.json().catch(() => ({}))) as {
              audioBase64?: string;
              mimeType?: string;
            };
            if (speechTokenRef.current !== token || mutedRef.current) return;
            if (data.audioBase64) {
              const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
              audioElRef.current = audio;
              audio.onended = () => {
                audioElRef.current = null;
                if (speechTokenRef.current === token) setState('idle');
              };
              audio.onerror = () => {
                audioElRef.current = null;
                speakFallback(text, lang, token);
              };
              await audio.play().catch(() => {
                audioElRef.current = null;
                speakFallback(text, lang, token);
              });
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
      speakFallback(text, lang, token);
    },
    [backendConnected, speakFallback, stopSpeech],
  );

  const sendVoicePrompt = useCallback(
    async (spokenText: string) => {
      const cleaned = spokenText.trim();
      if (!cleaned) {
        setState('idle');
        return;
      }
      setErrorMsg(null);
      setCaption(cleaned);
      setState('thinking');
      chatAbortRef.current?.abort();
      const controller = new AbortController();
      chatAbortRef.current = controller;

      try {
        const res = await fetch('/api/voice/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            language,
            message: cleaned,
            history: historyRef.current.slice(-16),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };
        if (!res.ok || !data.reply) {
          setErrorMsg(data.error || 'Unable to generate a voice reply right now.');
          setState('idle');
          return;
        }
        setReplyCaption(data.reply);
        onExchange(cleaned, data.reply);
        await speakText(data.reply, language);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setErrorMsg('Network error while connecting to NEXA Voice AI.');
        setState('idle');
      } finally {
        if (chatAbortRef.current === controller) chatAbortRef.current = null;
      }
    },
    [language, onExchange, speakText],
  );

  const transcribeBlob = useCallback(
    async (blob: Blob) => {
      if (!backendConnected) {
        setErrorMsg('Speech transcription needs a connected backend.');
        setState('idle');
        return;
      }
      setState('thinking');
      try {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const chunkSize = 0x8000;
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i += chunkSize) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        const res = await fetch('/api/voice/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64: btoa(binary),
            mimeType: blob.type || 'audio/webm',
            language,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          text?: string;
          error?: string;
        };
        if (!res.ok || !data.text?.trim()) {
          setErrorMsg(data.error || 'No speech detected. Tap the orb to try again.');
          setState('idle');
          return;
        }
        await sendVoicePrompt(data.text);
      } catch {
        setErrorMsg('Network error while transcribing audio.');
        setState('idle');
      }
    },
    [backendConnected, language, sendVoicePrompt],
  );

  const startAnalyser = useCallback(async (stream: MediaStream) => {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.72;
      ctx.createMediaStreamSource(stream).connect(analyser);
      audioCtxRef.current = ctx;
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(buf);
        setBars(computeWaveformBars(buf, BAR_COUNT));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Fallback gracefully
    }
  }, []);

  const startListening = useCallback(async () => {
    setErrorMsg(null);
    setCaption('');
    finalTextRef.current = '';
    stopSpeech();

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone access is unavailable in this browser.');
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = (err as { name?: string })?.name || '';
      setErrorMsg(
        name === 'NotAllowedError' || name === 'PermissionDeniedError'
          ? 'Microphone permission denied. Enable mic access in your browser settings.'
          : 'Could not access microphone device.',
      );
      setState('idle');
      return;
    }

    if (!mountedRef.current) {
      for (const track of stream.getTracks()) track.stop();
      return;
    }

    streamRef.current = stream;
    setState('listening');
    void startAnalyser(stream);

    const SpeechCtor = getSpeechCtor();
    if (SpeechCtor) {
      try {
        const rec = new SpeechCtor();
        rec.lang = langCfg.bcp47;
        rec.continuous = false;
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.onresult = (e) => {
          let interim = '';
          let fin = finalTextRef.current;
          for (let i = e.resultIndex; i < e.results.length; i += 1) {
            const t = e.results[i][0]?.transcript || '';
            if (e.results[i].isFinal) fin += `${t} `;
            else interim += t;
          }
          finalTextRef.current = fin;
          setCaption((fin + interim).trim());
        };
        rec.onerror = (e) => {
          if (e.error === 'no-speech') {
            setErrorMsg('No speech was heard. Tap the orb to speak again.');
          } else if (e.error === 'not-allowed') {
            setErrorMsg('Speech recognition permission was blocked.');
          } else if (e.error !== 'aborted') {
            setErrorMsg('Speech recognition stopped unexpectedly.');
          }
        };
        rec.onend = () => {
          recognitionRef.current = null;
          stopAnalyser();
          const spoken = finalTextRef.current.trim();
          finalTextRef.current = '';
          if (spoken) {
            void sendVoicePrompt(spoken);
          } else {
            setState((prev) => (prev === 'listening' ? 'idle' : prev));
          }
        };
        recognitionRef.current = rec;
        rec.start();
        return;
      } catch {
        recognitionRef.current = null;
      }
    }

    if (typeof MediaRecorder !== 'undefined') {
      chunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        chunksRef.current = [];
        stopAnalyser();
        if (blob.size > 0) void transcribeBlob(blob);
        else setState('idle');
      };
      recorderRef.current = rec;
      rec.start();
      return;
    }

    stopAnalyser();
    setState('idle');
    setErrorMsg('Audio recording is not supported in this browser.');
  }, [langCfg.bcp47, sendVoicePrompt, startAnalyser, stopAnalyser, stopSpeech, transcribeBlob]);

  const handleOrbTap = () => {
    if (state === 'listening') {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          stopListening();
          setState('idle');
        }
      } else if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      } else {
        stopListening();
        setState('idle');
      }
      return;
    }
    if (state === 'speaking') {
      stopSpeech();
      void startListening();
      return;
    }
    if (state === 'idle') {
      void startListening();
    }
  };

  if (!open) return null;

  const statusText =
    state === 'listening'
      ? langCfg.listeningLabel
      : state === 'thinking'
        ? langCfg.thinkingLabel
        : state === 'speaking'
          ? langCfg.speakingLabel
          : langCfg.readyLabel;

  const orbColor =
    state === 'listening'
      ? 'var(--accent-mint)'
      : state === 'speaking'
        ? 'var(--accent-brass)'
        : state === 'thinking'
          ? 'var(--accent-brass)'
          : 'var(--accent-brass)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NEXA Voice Mode"
      className="fixed inset-0 z-50 flex flex-col items-center justify-between p-6 sm:p-8"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Top ambient gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            state === 'listening'
              ? 'radial-gradient(circle at 50% 44%, rgba(62,213,152,0.16) 0%, transparent 55%)'
              : 'radial-gradient(circle at 50% 44%, rgba(232,184,109,0.16) 0%, transparent 55%)',
        }}
      />

      {/* Top controls */}
      <div className="flex w-full max-w-3xl items-center justify-between gap-4">
        <span className="nexa-display text-lg font-medium" style={{ color: 'var(--text-primary)' }}>
          NEXA <span style={{ color: 'var(--accent-brass)' }}>Voice</span>
        </span>

        <div
          role="tablist"
          aria-label="Voice language"
          className="flex items-center gap-1 rounded-full border p-1"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          {VOICE_LANGUAGES.map((opt) => {
            const active = language === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  stopListening();
                  stopSpeech();
                  onLanguageChange(opt.code);
                }}
                className="rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent-brass)' : 'transparent',
                  color: active ? 'var(--accent-brass-ink)' : 'var(--text-secondary)',
                }}
              >
                {opt.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center acoustic orb stage */}
      <div className="flex flex-col items-center text-center">
        <div className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
          {/* Outer atmospheric halo */}
          <span
            aria-hidden="true"
            className={`absolute inset-2 rounded-full border ${
              state === 'listening'
                ? 'nexa-orb-listen'
                : state === 'speaking'
                  ? 'nexa-orb-speak'
                  : state === 'thinking'
                    ? 'nexa-orb-think'
                    : ''
            }`}
            style={{
              borderColor: orbColor,
              opacity: state === 'idle' ? 0.25 : 0.55,
            }}
          />
          <span
            aria-hidden="true"
            className="absolute inset-8 rounded-full opacity-25 blur-2xl"
            style={{ backgroundColor: orbColor }}
          />
          <button
            type="button"
            onClick={handleOrbTap}
            disabled={state === 'thinking'}
            aria-label={statusText}
            className="relative flex h-36 w-36 items-center justify-center rounded-full border transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer disabled:cursor-wait sm:h-40 sm:w-40"
            style={{
              background:
                state === 'listening'
                  ? 'radial-gradient(circle at 32% 30%, #3ED598 0%, #0E3D2E 75%)'
                  : 'radial-gradient(circle at 32% 30%, #F0C684 0%, #3A2C16 78%)',
              borderColor: orbColor,
              boxShadow:
                state === 'listening'
                  ? '0 0 60px -12px rgba(62,213,152,0.55)'
                  : '0 0 60px -12px rgba(232,184,109,0.5)',
            }}
          >
            <Mic className="h-10 w-10 text-[#0B0F0D]" aria-hidden="true" />
          </button>
        </div>

        {/* Audio waveform */}
        <div
          aria-hidden="true"
          className="mt-4 flex h-10 items-center justify-center gap-1"
        >
          {bars.map((val, idx) => (
            <span
              key={idx}
              className={`h-full w-1 origin-center rounded-full transition-transform duration-100 ${
                state === 'speaking'
                  ? 'nexa-wave-speak'
                  : state === 'thinking'
                    ? 'nexa-wave-think'
                    : ''
              }`}
              style={{
                backgroundColor: orbColor,
                opacity: state === 'idle' ? 0.3 : 0.88,
                transform:
                  state === 'listening'
                    ? `scaleY(${val})`
                    : state === 'idle'
                      ? 'scaleY(0.16)'
                      : undefined,
                animationDelay: `${(idx % 6) * 110}ms`,
              }}
            />
          ))}
        </div>

        <p
          aria-live="polite"
          className="mt-5 text-base font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          {statusText}
        </p>

        <div className="mt-3 max-w-lg min-h-[56px] space-y-2 px-4">
          {caption && (
            <p className="text-sm italic" style={{ color: 'var(--text-secondary)' }}>
              &ldquo;{caption}&rdquo;
            </p>
          )}
          {replyCaption && state !== 'listening' && (
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              {replyCaption}
            </p>
          )}
          {!caption && !replyCaption && (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {langCfg.micPermissionHint}
            </p>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-3 inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs"
            style={{
              borderColor: 'var(--accent-danger)',
              backgroundColor: 'var(--bg-danger-soft)',
              color: 'var(--accent-danger)',
            }}
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Bottom dock controls */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => {
            setIsMuted((prev) => {
              const next = !prev;
              if (next) stopSpeech();
              return next;
            });
          }}
          aria-label={isMuted ? 'Unmute voice' : 'Mute voice'}
          className="inline-flex h-13 w-13 items-center justify-center rounded-full border transition-colors cursor-pointer"
          style={{
            borderColor: isMuted ? 'var(--accent-brass)' : 'var(--border-strong)',
            backgroundColor: isMuted ? 'var(--bg-accent-soft)' : 'var(--bg-surface)',
            color: isMuted ? 'var(--accent-brass)' : 'var(--text-primary)',
          }}
        >
          {isMuted ? <VolumeX className="h-5 w-5" aria-hidden="true" /> : <Volume2 className="h-5 w-5" aria-hidden="true" />}
        </button>

        {state === 'speaking' && (
          <button
            type="button"
            onClick={stopSpeech}
            aria-label="Stop speaking"
            className="inline-flex h-13 w-13 items-center justify-center rounded-full border transition-colors cursor-pointer"
            style={{
              borderColor: 'var(--accent-brass)',
              backgroundColor: 'var(--bg-accent-soft)',
              color: 'var(--accent-brass)',
            }}
          >
            <Square className="h-4 w-4 fill-current" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close voice mode"
          className="inline-flex h-13 w-13 items-center justify-center rounded-full border transition-colors cursor-pointer"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-danger-soft)',
            color: 'var(--accent-danger)',
          }}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
