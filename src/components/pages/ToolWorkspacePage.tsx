import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  Eraser,
  FileCode2,
  Loader2,
  Play,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getRelatedTools, type ToolDefinition } from '../../data/tools';
import type { BackendStatus } from '../../hooks/useBackendStatus';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  buildStructuredPrompt,
  countWordsAndChars,
  getDefaultOptions,
  validateToolInput,
} from '../../utils/toolLogic';
import { StatusBanner } from '../StatusBanner';
import { ToolCard } from '../ToolCard';
import { ToolIcon } from '../ToolIcon';

interface ToolWorkspacePageProps {
  tool: ToolDefinition;
  backendStatus: BackendStatus;
  onNavigate: (path: string) => void;
}

type ResultState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'not_connected'; message: string; promptPreview: string }
  | { kind: 'live_success'; output: string; promptPreview: string }
  | { kind: 'error'; message: string };

export function ToolWorkspacePage({
  tool,
  backendStatus,
  onNavigate,
}: ToolWorkspacePageProps) {
  usePageMeta({
    title: tool.seoTitle,
    description: tool.seoDescription,
    path: `/tools/${tool.slug}`,
  });

  const [input, setInput] = useState('');
  const [options, setOptions] = useState<Record<string, string>>(() =>
    getDefaultOptions(tool),
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [result, setResult] = useState<ResultState>({ kind: 'idle' });
  const [copiedState, setCopiedState] = useState<'none' | 'copied' | 'error'>('none');
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const requestAbortRef = useRef<AbortController | null>(null);

  // Reset form state cleanly when switching between the 7 tools
  useEffect(() => {
    requestAbortRef.current?.abort();
    requestAbortRef.current = null;
    setInput('');
    setOptions(getDefaultOptions(tool));
    setValidationError(null);
    setResult({ kind: 'idle' });
    setCopiedState('none');
    setShowPromptPreview(false);
    return () => {
      requestAbortRef.current?.abort();
    };
  }, [tool]);

  const metrics = useMemo(() => countWordsAndChars(input), [input]);
  const structuredPrompt = useMemo(
    () => buildStructuredPrompt(tool, input, options),
    [tool, input, options],
  );
  const relatedTools = useMemo(() => getRelatedTools(tool.slug, 3), [tool.slug]);

  const handleOptionChange = (optionId: string, value: string) => {
    setOptions((prev) => ({ ...prev, [optionId]: value }));
    if (validationError) setValidationError(null);
  };

  const handleUseSample = () => {
    setInput(tool.sampleInput);
    setValidationError(null);
    if (result.kind === 'error') {
      setResult({ kind: 'idle' });
    }
  };

  const handleClear = () => {
    setInput('');
    setOptions(getDefaultOptions(tool));
    setValidationError(null);
    setResult({ kind: 'idle' });
    setCopiedState('none');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCopiedState('none');

    const validation = validateToolInput(tool, input, options);
    if (!validation.valid) {
      setValidationError(validation.error || 'Please check your input.');
      return;
    }

    setValidationError(null);
    setResult({ kind: 'loading' });

    requestAbortRef.current?.abort();
    const controller = new AbortController();
    requestAbortRef.current = controller;

    try {
      const response = await fetch('/api/tools/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          toolId: tool.id,
          input,
          options,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        connected?: boolean;
        code?: string;
        output?: string;
        promptPreview?: string;
        error?: string;
      };

      if (response.status === 503 || data.code === 'BACKEND_NOT_CONNECTED') {
        setResult({
          kind: 'not_connected',
          message:
            data.error ||
            'AI generation backend is not yet connected. No simulated results are shown.',
          promptPreview: data.promptPreview || structuredPrompt,
        });
        return;
      }

      if (!response.ok) {
        setResult({
          kind: 'error',
          message: data.error || 'Unable to process your request. Please try again.',
        });
        return;
      }

      if (typeof data.output === 'string' && data.output.trim()) {
        setResult({
          kind: 'live_success',
          output: data.output,
          promptPreview: data.promptPreview || structuredPrompt,
        });
      } else {
        setResult({
          kind: 'error',
          message: 'No text was returned from the backend. Please try again.',
        });
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return;
      }
      setResult({
        kind: 'error',
        message:
          'Unable to reach the backend service. Please verify your connection and try again.',
      });
    } finally {
      if (requestAbortRef.current === controller) {
        requestAbortRef.current = null;
      }
    }
  };

  const copyPayload = useMemo(() => {
    if (result.kind === 'live_success') {
      return result.output;
    }
    if (input.trim()) {
      return result.kind === 'not_connected'
        ? result.promptPreview
        : structuredPrompt;
    }
    return '';
  }, [input, result, structuredPrompt]);

  const copyButtonLabel =
    result.kind === 'live_success' ? 'Copy Output' : 'Copy Prompt Brief';

  const handleCopy = async () => {
    if (!copyPayload) {
      setValidationError('Enter input text or generate output before copying.');
      return;
    }
    try {
      await navigator.clipboard.writeText(copyPayload);
      setCopiedState('copied');
      setTimeout(() => setCopiedState('none'), 2200);
    } catch {
      // Fallback for restricted clipboard contexts
      try {
        const helper = document.createElement('textarea');
        helper.value = copyPayload;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(helper);
        setCopiedState(ok ? 'copied' : 'error');
        setTimeout(() => setCopiedState('none'), 2200);
      } catch {
        setCopiedState('error');
        setTimeout(() => setCopiedState('none'), 2500);
      }
    }
  };

  const isLoading = result.kind === 'loading';
  const charOverLimit = metrics.characters > tool.maxChars;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Breadcrumb & Heading */}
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
          <a
            href="/tools"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/tools');
            }}
            className="hover:text-slate-100"
          >
            AI Tools
          </a>
          <span className="mx-2" aria-hidden="true">/</span>
          <span className="text-slate-200">{tool.name}</span>
        </nav>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-700/70 bg-[#0C1222] text-violet-300">
              <ToolIcon name={tool.iconName} className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400">
                {tool.category} <span aria-hidden="true">·</span> {tool.categorySubtitle}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-50 sm:text-3xl">
                {tool.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
                {tool.description}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <StatusBanner status={backendStatus} />
        </div>
      </div>

      {/* Main 2-column Workspace */}
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Input & Controls */}
        <form
          onSubmit={handleGenerate}
          noValidate
          className="nexa-card flex flex-col rounded-2xl p-6 lg:col-span-7"
        >
          <div className="space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`tool-input-${tool.slug}`}
                  className="text-sm font-semibold text-slate-100"
                >
                  {tool.inputLabel}
                </label>
                <button
                  type="button"
                  onClick={handleUseSample}
                  className="text-xs font-medium text-violet-300 transition-colors hover:text-blue-300 cursor-pointer"
                >
                  Try example input
                </button>
              </div>

              <textarea
                id={`tool-input-${tool.slug}`}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                rows={7}
                placeholder={tool.inputPlaceholder}
                aria-invalid={Boolean(validationError) || charOverLimit}
                aria-describedby={`tool-help-${tool.slug}`}
                className="nexa-input mt-2.5 w-full rounded-xl p-4 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 sm:text-[15px]"
              />

              <div
                id={`tool-help-${tool.slug}`}
                className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <span className="text-slate-500">
                  Minimum {tool.minChars} characters
                </span>
                <span
                  className={`font-mono tabular-nums ${
                    charOverLimit ? 'text-rose-300' : 'text-slate-400'
                  }`}
                >
                  {metrics.words} {metrics.words === 1 ? 'word' : 'words'} ·{' '}
                  {metrics.characters.toLocaleString()} / {tool.maxChars.toLocaleString()} chars
                </span>
              </div>

              {validationError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-100"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-300"
                    aria-hidden="true"
                  />
                  <span>{validationError}</span>
                </div>
              )}
            </div>

            {/* Tool-Specific Options */}
            <div
              className={`grid gap-4 border-t border-slate-800/80 pt-5 ${
                tool.options.length === 2
                  ? 'sm:grid-cols-2'
                  : 'sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {tool.options.map((opt) => (
                <div key={opt.id}>
                  <label
                    htmlFor={`opt-${tool.slug}-${opt.id}`}
                    className="block text-xs font-medium text-slate-300"
                  >
                    {opt.label}
                  </label>
                  <div className="relative mt-1.5">
                    <select
                      id={`opt-${tool.slug}-${opt.id}`}
                      value={options[opt.id] ?? opt.defaultValue}
                      onChange={(e) => handleOptionChange(opt.id, e.target.value)}
                      className="nexa-input h-10 w-full appearance-none rounded-xl pl-3 pr-9 text-sm text-slate-100 cursor-pointer"
                    >
                      {opt.choices.map((choice) => (
                        <option
                          key={choice.value}
                          value={choice.value}
                          className="bg-[#0C1222] text-slate-100"
                        >
                          {choice.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-5">
            <button
              type="submit"
              disabled={isLoading}
              className="nexa-btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {backendStatus.connected ? 'Generating...' : 'Checking backend...'}
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Generate
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-4 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
              Clear
            </button>

            <button
              type="button"
              onClick={() => setShowPromptPreview((prev) => !prev)}
              className="ml-auto inline-flex h-10 items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-violet-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCode2 className="h-4 w-4" aria-hidden="true" />
              {showPromptPreview ? 'Hide prompt brief' : 'Preview prompt brief'}
            </button>
          </div>
        </form>

        {/* Right: Output / Honest Backend State */}
        <section
          aria-label={tool.outputLabel}
          className="nexa-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-5"
        >
          <div className="flex flex-1 flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  {tool.outputLabel}
                </h2>
                <p className="text-xs text-slate-500">
                  {result.kind === 'live_success'
                    ? 'Returned from live backend'
                    : backendStatus.connected
                      ? 'Ready for generation'
                      : 'Preview mode · Not connected'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                disabled={!copyPayload}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-violet-500/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedState === 'copied' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    {copyButtonLabel}
                  </>
                )}
              </button>
            </div>

            {copiedState === 'error' && (
              <p role="alert" className="mt-3 text-xs text-rose-300">
                Could not access clipboard automatically. Please select and copy the text manually.
              </p>
            )}

            <div className="mt-5 flex flex-1 flex-col">
              {result.kind === 'loading' && (
                <div className="space-y-3 py-4" aria-live="polite">
                  <div className="h-4 w-3/4 rounded bg-slate-800/80" />
                  <div className="h-4 w-full rounded bg-slate-800/60" />
                  <div className="h-4 w-5/6 rounded bg-slate-800/60" />
                  <p className="pt-2 text-xs text-slate-400">
                    Contacting <code className="font-mono text-violet-300">/api/tools/generate</code>...
                  </p>
                </div>
              )}

              {result.kind === 'live_success' && (
                <div
                  aria-live="polite"
                  className="flex-1 whitespace-pre-wrap rounded-xl bg-[#060913]/80 p-4 text-sm leading-relaxed text-slate-100"
                >
                  {result.output}
                </div>
              )}

              {result.kind === 'not_connected' && (
                <div className="space-y-4" aria-live="polite">
                  <div className="rounded-xl border border-violet-500/25 bg-violet-500/10 p-4 text-sm leading-relaxed text-slate-200">
                    <p className="font-semibold text-slate-50">
                      Backend not connected yet
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {result.message} Your request passed validation and was structured for the
                      server route <code className="font-mono text-violet-200">POST /api/tools/generate</code>.
                    </p>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-medium text-slate-400">
                      Prepared prompt brief (ready to copy or send once connected):
                    </p>
                    <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#060913]/90 p-3.5 font-mono text-xs leading-relaxed text-slate-300">
                      {result.promptPreview}
                    </pre>
                  </div>
                </div>
              )}

              {result.kind === 'error' && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-100"
                >
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-rose-300"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">Request could not complete</p>
                    <p className="mt-1 text-xs leading-relaxed text-rose-200">
                      {result.message}
                    </p>
                  </div>
                </div>
              )}

              {result.kind === 'idle' && (
                <div className="flex flex-1 flex-col justify-between gap-5">
                  {showPromptPreview ? (
                    <div>
                      <p className="mb-2 text-xs font-medium text-slate-400">
                        Live structured prompt preview:
                      </p>
                      <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#060913]/90 p-3.5 font-mono text-xs leading-relaxed text-slate-300">
                        {input.trim()
                          ? structuredPrompt
                          : `${structuredPrompt.replace('User Input:\n', 'User Input:\n[Your text will appear here]')}`}
                      </pre>
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#060913]/50 px-5 py-10 text-center">
                      <p className="text-sm font-medium text-slate-300">
                        No output generated yet
                      </p>
                      <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
                        {tool.outputEmptyHint}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Prompt Tips */}
          <div className="mt-6 border-t border-slate-800/80 pt-4">
            <h3 className="text-xs font-semibold text-slate-300">
              Tips for better inputs
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-400">
              {tool.tips.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="text-violet-400" aria-hidden="true">·</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Related Tools */}
      <section className="mt-16 border-t border-slate-800/70 pt-12">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-100">More AI Tools</h2>
          <a
            href="/tools"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/tools');
            }}
            className="text-sm font-medium text-violet-300 hover:text-blue-300 whitespace-nowrap shrink-0"
          >
            View all 7
          </a>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {relatedTools.map((rel) => (
            <ToolCard key={rel.id} tool={rel} onNavigate={onNavigate} />
          ))}
        </div>
      </section>
    </div>
  );
}
