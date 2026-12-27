import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TOOL_CATEGORIES, TOOLS, type ToolCategory } from '../../data/tools';
import { usePageMeta } from '../../hooks/usePageMeta';
import { filterTools } from '../../utils/toolLogic';
import { ToolCard } from '../ToolCard';

interface AllToolsPageProps {
  searchParams: string;
  onNavigate: (path: string) => void;
}

export function AllToolsPage({ searchParams, onNavigate }: AllToolsPageProps) {
  usePageMeta({
    title: 'All AI Tools – NEXA AI',
    description:
      'Browse and filter all seven NEXA AI productivity tools for writing, summarizing, social captions, hashtags, YouTube titles, email drafting, and rewriting.',
    path: '/tools',
  });

  const initialQuery = useMemo(() => {
    const params = new URLSearchParams(searchParams);
    return params.get('q') || '';
  }, [searchParams]);

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<'All' | ToolCategory>('All');

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const filtered = useMemo(
    () => filterTools(TOOLS, query, category),
    [query, category],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-2xl">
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
          <span className="text-slate-200">AI Tools</span>
        </nav>

        <h1 className="mt-4 text-3xl font-bold text-slate-50 sm:text-4xl">
          All AI Tools
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-400">
          Explore focused productivity workspaces built for clear writing,
          summaries, social publishing, video titles, and email communication.
        </p>
      </div>

      {/* Filter & Search bar */}
      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <label htmlFor="directory-search" className="sr-only">
            Filter AI tools
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="directory-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools by name or task..."
            className="nexa-input h-11 w-full rounded-xl pl-10 pr-10 text-sm text-slate-100 placeholder:text-slate-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Tool category filter"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800/80 bg-[#0C1222] p-1"
          >
            {TOOL_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <p className="mt-6 text-xs text-slate-400 tabular-nums">
        Showing {filtered.length} of {TOOLS.length} tools
      </p>

      {filtered.length === 0 ? (
        <div className="nexa-card mt-6 rounded-2xl px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-100">
            No matching tools found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            Try a different keyword or reset the category filter to browse all
            seven NEXA AI tools.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-5 text-sm font-medium text-slate-100 transition-colors hover:border-violet-500/50 cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  );
}
