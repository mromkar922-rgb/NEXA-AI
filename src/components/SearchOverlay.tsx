import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TOOLS } from '../data/tools';
import { filterTools } from '../utils/toolLogic';
import { ToolIcon } from './ToolIcon';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export function SearchOverlay({ open, onClose, onNavigate }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(() => filterTools(TOOLS, query, 'All'), [query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      cancelAnimationFrame(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#04060D]/80 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Search AI tools"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700/70 bg-[#0C1222] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-violet-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search AI tools by name or task..."
            aria-label="Search AI tools by name or task"
            className="w-full bg-transparent text-base text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm text-slate-400">
                No tools matched &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-3 text-sm font-medium text-violet-400 hover:text-violet-300 cursor-pointer"
              >
                Show all 7 tools
              </button>
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((tool) => (
                <li key={tool.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(`/tools/${tool.slug}`);
                    }}
                    className="group flex w-full items-center justify-between gap-4 rounded-xl px-3 py-3 text-left transition-colors hover:bg-slate-800/70 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-[#060913] text-violet-300 group-hover:border-violet-500/40">
                        <ToolIcon name={tool.iconName} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-100">
                          {tool.name}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {tool.category} · {tool.categorySubtitle}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-300"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 px-4 py-2.5 text-xs text-slate-500">
          <span>{results.length} of {TOOLS.length} tools shown</span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('/tools');
            }}
            className="font-medium text-violet-400 hover:text-violet-300 cursor-pointer"
          >
            Browse full directory
          </button>
        </div>
      </div>
    </div>
  );
}
