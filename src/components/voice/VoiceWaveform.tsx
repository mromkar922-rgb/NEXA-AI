import type { VoiceAssistantState } from '../../data/voiceConfig';

interface VoiceWaveformProps {
  state: VoiceAssistantState;
  bars: number[];
}

export function VoiceWaveform({ state, bars }: VoiceWaveformProps) {
  return (
    <div
      data-testid="voice-waveform"
      data-state={state}
      aria-hidden="true"
      className="flex h-12 items-center justify-center gap-1.5"
    >
      {bars.map((amplitude, idx) => {
        const isListening = state === 'listening';
        const isSpeaking = state === 'speaking';
        const isThinking = state === 'thinking';

        const colorClass = isListening
          ? 'from-violet-400 to-blue-400'
          : isSpeaking
            ? 'from-blue-400 to-violet-400'
            : isThinking
              ? 'from-violet-500/80 to-indigo-400/80'
              : 'from-slate-600/60 to-slate-500/60';

        const heightScale = isListening
          ? Math.max(0.18, Math.min(1, amplitude))
          : isSpeaking
            ? 0.28 + Math.abs(Math.sin(idx * 0.72)) * 0.6
            : isThinking
              ? 0.22 + (idx % 3 === 1 ? 0.24 : 0.1)
              : 0.14 + Math.abs(Math.sin(idx * 0.55)) * 0.1;

        const animationClass = isSpeaking
          ? 'nexa-wave-speak'
          : isThinking
            ? 'nexa-wave-think'
            : '';

        return (
          <span
            key={idx}
            className={`w-1.5 rounded-full bg-gradient-to-t ${colorClass} ${animationClass}`}
            style={{
              height: '44px',
              transform: `scaleY(${heightScale})`,
              transformOrigin: 'center',
              transition: isListening
                ? 'transform 90ms ease-out'
                : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
              animationDelay: `${idx * 65}ms`,
            }}
          />
        );
      })}
    </div>
  );
}
