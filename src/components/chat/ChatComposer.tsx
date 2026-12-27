import {
  ArrowUp,
  AudioLines,
  ChevronDown,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TOOLS, type ToolDefinition } from '../../data/tools';
import { ToolIcon } from '../ToolIcon';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isStreaming: boolean;
  isDictating: boolean;
  isTranscribing: boolean;
  onToggleDictation: () => void;
  onOpenVoiceMode: () => void;
  activeTool: ToolDefinition | null;
  toolOptions: Record<string, string>;
  onSelectTool: (toolId: string | null) => void;
  onChangeToolOption: (optionId: string, value: string) => void;
  autoFocus?: boolean;
  placeholder?: string;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
  isDictating,
  isTranscribing,
  onToggleDictation,
  onOpenVoiceMode,
  activeTool,
  toolOptions,
  onSelectTool,
  onChangeToolOption,
  autoFocus = false,
  placeholder,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 196)}px`;
  }, [value]);

  useEffect(() => {
    if (!toolsMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [toolsMenuOpen]);

  const effectivePlaceholder =
    placeholder ||
    (activeTool ? activeTool.inputPlaceholder : 'Message NEXA AI in any language...');

  const canSend = value.trim().length > 0 && !isStreaming && !isTranscribing;

  return (
    <div className="relative w-full">
      {/* Compact active Tool options strip above the textarea */}
      {activeTool && (
        <div
          className="mb-2 flex flex-wrap items-center gap-2 px-1 text-xs"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span
            className="inline-flex items-center gap-1.5 font-medium"
            style={{ color: 'var(--accent-brass)' }}
          >
            <ToolIcon name={activeTool.iconName} className="h-3.5 w-3.5" />
            {activeTool.shortName}
          </span>

          <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>
            ·
          </span>

          {activeTool.options.map((opt) => (
            <label key={opt.id} className="relative inline-flex items-center">
              <span className="sr-only">{opt.label}</span>
              <select
                value={toolOptions[opt.id] ?? opt.defaultValue}
                onChange={(e) => onChangeToolOption(opt.id, e.target.value)}
                className="h-7 appearance-none rounded-lg border pl-2.5 pr-6 text-[11.5px] font-medium outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {opt.choices.map((c) => (
                  <option
                    key={c.value}
                    value={c.value}
                    style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
                  >
                    {c.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-1.5 h-3 w-3"
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
            </label>
          ))}

          <button
            type="button"
            onClick={() => onSelectTool(null)}
            className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] transition-colors cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Exit tool mode"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Standard chat
          </button>
        </div>
      )}

      {/* Main rounded floating composer box */}
      <div className="nexa-composer-shell relative rounded-[26px] px-3.5 pb-2.5 pt-3 sm:px-4">
        <label htmlFor="nexa-main-composer" className="sr-only">
          Message NEXA AI
        </label>
        <textarea
          ref={textareaRef}
          id="nexa-main-composer"
          rows={1}
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (canSend) onSubmit();
            }
          }}
          placeholder={
            isDictating
              ? 'Listening... speak now'
              : isTranscribing
                ? 'Transcribing your voice...'
                : effectivePlaceholder
          }
          className="nexa-scrollbar block max-h-[196px] min-h-[28px] w-full resize-none bg-transparent px-1 text-[15px] leading-relaxed outline-none placeholder:opacity-65"
          style={{ color: 'var(--text-primary)' }}
        />

        {/* Composer bottom action bar */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {/* + Tool picker popover */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setToolsMenuOpen((prev) => !prev)}
                aria-label="Choose an AI tool"
                aria-expanded={toolsMenuOpen}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer"
                style={{
                  borderColor: toolsMenuOpen ? 'var(--border-accent)' : 'var(--border-subtle)',
                  backgroundColor: toolsMenuOpen ? 'var(--bg-accent-soft)' : 'transparent',
                  color: toolsMenuOpen ? 'var(--accent-brass)' : 'var(--text-secondary)',
                }}
                title="Switch AI tool mode"
              >
                <Plus className={`h-4 w-4 transition-transform ${toolsMenuOpen ? 'rotate-45' : ''}`} aria-hidden="true" />
              </button>

              {toolsMenuOpen && (
                <div
                  role="menu"
                  aria-label="Specialized AI tools"
                  className="absolute bottom-12 left-0 z-40 w-64 overflow-hidden rounded-2xl border p-1.5 shadow-2xl"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectTool(null);
                      setToolsMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      backgroundColor: !activeTool ? 'var(--bg-accent-soft)' : 'transparent',
                      color: !activeTool ? 'var(--accent-brass)' : 'var(--text-primary)',
                    }}
                  >
                    <span>General Chat</span>
                    <span style={{ color: 'var(--text-muted)' }}>Default</span>
                  </button>
                  <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
                  {TOOLS.map((tool) => {
                    const selected = activeTool?.id === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSelectTool(tool.id);
                          setToolsMenuOpen(false);
                          textareaRef.current?.focus();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer"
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

          <div className="flex items-center gap-1.5">
            {/* Dictate button (speech-to-text into composer) */}
            <button
              type="button"
              onClick={onToggleDictation}
              disabled={isTranscribing}
              aria-label={isDictating ? 'Stop dictation' : 'Dictate message'}
              title={isDictating ? 'Stop dictation' : 'Speak into prompt'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: isDictating ? 'var(--bg-mint-soft)' : 'transparent',
                color: isDictating ? 'var(--accent-mint)' : 'var(--text-secondary)',
              }}
            >
              {isTranscribing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : isDictating ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {/* Full Live Voice Mode button */}
            {!canSend && !isStreaming && (
              <button
                type="button"
                onClick={onOpenVoiceMode}
                aria-label="Open live voice mode"
                title="Live Voice Mode"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-brass)',
                  color: 'var(--accent-brass-ink)',
                }}
              >
                <AudioLines className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {/* Send / Stop primary button */}
            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop generating"
                title="Stop generating"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--text-primary)',
                  color: 'var(--bg-canvas)',
                }}
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              </button>
            ) : canSend ? (
              <button
                type="button"
                onClick={onSubmit}
                aria-label="Send message"
                title="Send message"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-brass)',
                  color: 'var(--accent-brass-ink)',
                }}
              >
                <ArrowUp className="h-4 w-4 stroke-[2.4]" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
