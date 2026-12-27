import { ArrowRight, Mic, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FAQ_ITEMS } from '../../data/faqs';
import {
  getPopularTools,
  TOOL_CATEGORIES,
  TOOLS,
  type ToolCategory,
} from '../../data/tools';
import { usePageMeta } from '../../hooks/usePageMeta';
import { filterTools } from '../../utils/toolLogic';
import { FaqAccordion } from '../FaqAccordion';
import { ToolCard } from '../ToolCard';
import { ToolIcon } from '../ToolIcon';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_nexa_neural_1798367641989.jpg';
const WORKFLOW_IMAGE = '/src/assets/images/nexa_workflow_visual_1798367646814.jpg';

const WHY_NEXA = [
  {
    index: '01.',
    title: 'Focused, single-purpose tools',
    description:
      'Skip complex prompt engineering templates. Each workspace includes tailored inputs and presets matched directly to the writing task.',
  },
  {
    index: '02.',
    title: 'Server-first privacy architecture',
    description:
      'Frontend code stays completely free of API keys. Requests route cleanly through a dedicated Node.js backend ready for Gemini integration.',
  },
  {
    index: '03.',
    title: 'No account walls or fake clutter',
    description:
      'Explore every tool immediately without forced sign-ups, popups, fabricated metrics, or simulated AI outputs.',
  },
  {
    index: '04.',
    title: 'Consistent across every screen',
    description:
      'Built for comfortable reading and editing on desktop monitors, tablets, and mobile phones with responsive dark surfaces.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01.',
    title: 'Choose a tool for your task',
    description:
      'Search or browse the toolkit for drafting, summarizing, captions, hashtags, video titles, emails, or rewriting.',
  },
  {
    step: '02.',
    title: 'Add context and tune options',
    description:
      'Enter your notes or draft text, then adjust tone, length, platform, or format with built-in input validation.',
  },
  {
    step: '03.',
    title: 'Review, generate, and copy',
    description:
      'Inspect the structured prompt brief in preview mode or receive live responses once the Gemini backend is connected.',
  },
];

export function HomePage({ onNavigate }: HomePageProps) {
  usePageMeta({
    title: 'NEXA AI – Your AI Toolkit. One Smart Place.',
    description:
      'Discover focused AI productivity tools to write, summarize, craft social captions, generate YouTube titles, draft emails, and rewrite text with NEXA AI.',
    path: '/',
  });

  const [heroQuery, setHeroQuery] = useState('');
  const [heroFocused, setHeroFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'All' | ToolCategory>('All');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [workflowImgFailed, setWorkflowImgFailed] = useState(false);

  const popularTools = useMemo(() => getPopularTools(), []);
  const heroSuggestions = useMemo(
    () => (heroQuery.trim() ? filterTools(TOOLS, heroQuery, 'All').slice(0, 5) : []),
    [heroQuery],
  );
  const filteredAllTools = useMemo(
    () => filterTools(TOOLS, '', activeCategory),
    [activeCategory],
  );

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    if (!trimmed) {
      onNavigate('/tools');
      return;
    }
    const exactOrSingle = filterTools(TOOLS, trimmed, 'All');
    if (exactOrSingle.length === 1) {
      onNavigate(`/tools/${exactOrSingle[0].slug}`);
      return;
    }
    onNavigate(`/tools?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="flex flex-col">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/60 bg-[#060913]">
        {/* Atmospheric background artwork + measured contrast scrim */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {!heroImgFailed && (
            <img
              src={HERO_IMAGE}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-full w-full object-cover object-center opacity-70"
            />
          )}
          <div className="absolute inset-0 nexa-hero-glow" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#060913]/65 via-[#060913]/55 to-[#060913]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060913]/90 via-[#060913]/55 to-transparent" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-violet-300">
              Your AI Toolkit. One Smart Place.
            </p>
            <h1 className="mt-4 text-[clamp(2.35rem,5vw,3.85rem)] font-bold leading-[1.08] tracking-tight text-slate-50">
              Unlock Your Productivity with AI
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Discover powerful AI tools to write, create, summarize and work smarter.
            </p>

            {/* Large Search Bar */}
            <form
              onSubmit={handleHeroSearchSubmit}
              className="relative mt-9 max-w-xl"
              role="search"
              aria-label="Search NEXA AI tools"
            >
              <label htmlFor="hero-tool-search" className="sr-only">
                Search your favorite AI tool
              </label>
              <div className="flex items-center gap-1.5 rounded-2xl border border-slate-700/80 bg-[#0B1120]/90 p-1.5 shadow-2xl backdrop-blur-md transition-colors focus-within:border-violet-500/70 sm:gap-2 sm:p-2">
                <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400 sm:ml-3 sm:h-5 sm:w-5" aria-hidden="true" />
                <input
                  id="hero-tool-search"
                  type="search"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  onFocus={() => setHeroFocused(true)}
                  onBlur={() => setTimeout(() => setHeroFocused(false), 160)}
                  placeholder="Search your favorite AI tool..."
                  autoComplete="off"
                  className="w-full min-w-0 bg-transparent px-1.5 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none sm:px-2 sm:py-2.5 sm:text-base"
                />
                <button
                  type="submit"
                  className="nexa-btn-primary inline-flex h-10 shrink-0 items-center justify-center rounded-xl px-3.5 text-sm font-semibold text-white whitespace-nowrap cursor-pointer sm:h-11 sm:px-5"
                >
                  Search
                </button>
              </div>

              {heroFocused && heroQuery.trim().length > 0 && (
                <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-slate-700/80 bg-[#0C1222] shadow-2xl">
                  {heroSuggestions.length === 0 ? (
                    <div className="px-4 py-4 text-sm text-slate-400">
                      No matching tools for &ldquo;{heroQuery}&rdquo;. Press Search to browse all tools.
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-800/70">
                      {heroSuggestions.map((tool) => (
                        <li key={tool.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => onNavigate(`/tools/${tool.slug}`)}
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-800/70 cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <ToolIcon
                                name={tool.iconName}
                                className="h-4 w-4 shrink-0 text-violet-300"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-slate-100">
                                  {tool.name}
                                </p>
                                <p className="truncate text-xs text-slate-400">
                                  {tool.category} · {tool.categorySubtitle}
                                </p>
                              </div>
                            </div>
                            <ArrowRight
                              className="h-4 w-4 shrink-0 text-slate-500"
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </form>

            {/* Primary & Voice CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="/tools"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/tools');
                }}
                className="nexa-btn-primary inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white whitespace-nowrap shrink-0"
              >
                Explore Tools
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="/voice-ai"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/voice-ai');
                }}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 text-sm font-medium text-slate-100 transition-colors hover:border-violet-500/60 hover:bg-slate-800/80 whitespace-nowrap shrink-0"
              >
                <Mic className="h-4 w-4 text-violet-300" aria-hidden="true" />
                Try Voice AI
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Popular Tools */}
      <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-violet-300">Start here</p>
            <h2 className="mt-1.5 text-2xl font-bold text-slate-100 sm:text-3xl">
              Popular Tools
            </h2>
          </div>
          <a
            href="/tools"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/tools');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 transition-colors hover:text-violet-300 whitespace-nowrap shrink-0"
          >
            View all 7 tools
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {popularTools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              onNavigate={onNavigate}
              featured
            />
          ))}
        </div>
      </section>

      {/* 3. All Tools with category filter tabs */}
      <section
        id="all-tools"
        className="border-y border-slate-800/60 bg-[#080C18]/70"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-medium text-blue-300">Complete suite</p>
              <h2 className="mt-1.5 text-2xl font-bold text-slate-100 sm:text-3xl">
                All AI Tools
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
                Choose a tool tailored to writing, summarizing, social media
                publishing, video titles, or everyday email replies.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter tools by category"
              className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800/80 bg-[#060913] p-1"
            >
              {TOOL_CATEGORIES.map((category) => {
                const active = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(category)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAllTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Why Choose NEXA AI */}
      <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-sm font-medium text-violet-300">Built with clarity</p>
            <h2 className="mt-1.5 text-2xl font-bold text-slate-100 sm:text-3xl">
              Why Choose NEXA AI
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-[15px]">
              Thoughtful defaults, honest preview labeling, and clean architecture
              so you can focus on the words rather than fighting cluttered menus.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:col-span-8">
            {WHY_NEXA.map((item) => (
              <div
                key={item.index}
                className="border-t border-slate-800/90 pt-5"
              >
                <span className="font-mono text-xs font-medium tabular-nums text-blue-300">
                  {item.index}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-slate-100">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How It Works */}
      <section className="border-y border-slate-800/60 bg-[#080C18]/70">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-sm font-medium text-blue-300">Simple workflow</p>
              <h2 className="mt-1.5 text-2xl font-bold text-slate-100 sm:text-3xl">
                How It Works
              </h2>

              <ol className="mt-8 space-y-6">
                {HOW_IT_WORKS.map((item) => (
                  <li key={item.step} className="flex gap-4">
                    <span className="font-mono text-sm font-medium tabular-nums text-violet-300 pt-0.5">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-slate-100">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-9">
                <a
                  href="/tools/ai-text-generator"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/tools/ai-text-generator');
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 text-sm font-medium text-slate-100 transition-colors hover:border-violet-500/50 whitespace-nowrap shrink-0"
                >
                  Open AI Text Generator
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[260px] overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0C1222]">
                {!workflowImgFailed ? (
                  <img
                    src={WORKFLOW_IMAGE}
                    alt="Dark optical prism directing a single blue light beam into structured violet streams, representing focused input-to-output productivity."
                    referrerPolicy="no-referrer"
                    onError={() => setWorkflowImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[260px] items-center justify-center bg-gradient-to-br from-violet-950/50 via-[#0C1222] to-blue-950/40 p-8 text-center">
                    <p className="text-sm text-slate-400">
                      Structured Input → Server API → Refined Output
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FAQ Section */}
      <section
        id="faq"
        className="mx-auto w-full max-w-4xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="text-center">
          <p className="text-sm font-medium text-violet-300">Good to know</p>
          <h2 className="mt-1.5 text-2xl font-bold text-slate-100 sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
            Clear answers about what works right now in preview mode and how the
            server-side backend is structured.
          </p>
        </div>

        <div className="mt-10">
          <FaqAccordion items={FAQ_ITEMS} />
        </div>
      </section>
    </div>
  );
}
