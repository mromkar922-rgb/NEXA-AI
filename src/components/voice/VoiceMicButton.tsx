import { Loader2, Mic, MicOff, Square } from 'lucide-react';
import type { VoiceAssistantState } from '../../data/voiceConfig';

interface VoiceMicButtonProps {
  state: VoiceAssistantState;
  disabled?: boolean;
  onClick: () => void;
}

export function VoiceMicButton({
  state,
  disabled = false,
  onClick,
}: VoiceMicButtonProps) {
  const isListening = state === 'listening';
  const isThinking = state === 'thinking';
  const isSpeaking = state === 'speaking';

  const ariaLabel = isListening
    ? 'Stop listening and send speech'
    : isThinking
      ? 'Waiting for AI response'
      : isSpeaking
        ? 'Interrupt speech and ask another question'
        : 'Start speaking';

  return (
    <div className="relative flex h-40 w-40 items-center justify-center sm:h-44 sm:w-44">
      {/* Subtle reactive aura rings */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-full transition-opacity duration-300 ${
          isListening
            ? 'nexa-orb-ring-listen opacity-100'
            : isSpeaking
              ? 'nexa-orb-ring-speak opacity-100'
              : isThinking
                ? 'nexa-orb-ring-think opacity-90'
                : 'opacity-40'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(124,58,237,0.34) 0%, rgba(59,130,246,0.18) 45%, transparent 72%)',
        }}
      />

      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-4 rounded-full border transition-all duration-300 ${
          isListening
            ? 'border-violet-400/60 scale-110'
            : isSpeaking
              ? 'border-blue-400/60 scale-105'
              : isThinking
                ? 'border-indigo-400/50 scale-100'
                : 'border-slate-700/60 scale-95'
        }`}
      />

      <button
        type="button"
        onClick={onClick}
        disabled={disabled || isThinking}
        aria-label={ariaLabel}
        aria-pressed={isListening}
        data-state={state}
        className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full border text-white transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 cursor-pointer sm:h-28 sm:w-28 ${
          isListening
            ? 'border-violet-300/70 scale-105 shadow-[0_0_52px_rgba(139,92,246,0.75),0_0_90px_rgba(59,130,246,0.45)]'
            : isSpeaking
              ? 'border-blue-300/70 shadow-[0_0_48px_rgba(59,130,246,0.7),0_0_84px_rgba(124,58,237,0.45)]'
              : isThinking
                ? 'border-indigo-300/50 shadow-[0_0_36px_rgba(99,102,241,0.55)] cursor-wait'
                : disabled
                  ? 'border-slate-700 bg-slate-900 text-slate-500 cursor-not-allowed shadow-none'
                  : 'border-violet-400/45 shadow-[0_0_38px_rgba(124,58,237,0.45),0_0_64px_rgba(59,130,246,0.22)] hover:scale-105 hover:shadow-[0_0_50px_rgba(139,92,246,0.65),0_0_85px_rgba(59,130,246,0.38)]'
        }`}
        style={
          disabled
            ? undefined
            : {
                backgroundImage: isListening
                  ? 'linear-gradient(135deg, #8B5CF6 0%, #2563EB 100%)'
                  : isSpeaking
                    ? 'linear-gradient(135deg, #3B82F6 0%, #7C3AED 100%)'
                    : 'linear-gradient(145deg, #6D28D9 0%, #2563EB 100%)',
              }
        }
      >
        {isThinking ? (
          <Loader2 className="h-9 w-9 animate-spin" aria-hidden="true" />
        ) : isListening ? (
          <Square className="h-8 w-8 fill-white/90" aria-hidden="true" />
        ) : disabled ? (
          <MicOff className="h-9 w-9" aria-hidden="true" />
        ) : (
          <Mic className="h-9 w-9 sm:h-10 sm:w-10" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
