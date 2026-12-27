import { ArrowUpRight } from 'lucide-react';
import type { ToolDefinition } from '../data/tools';
import { ToolIcon } from './ToolIcon';

interface ToolCardProps {
  tool: ToolDefinition;
  onNavigate: (path: string) => void;
  featured?: boolean;
}

export function ToolCard({ tool, onNavigate, featured = false }: ToolCardProps) {
  return (
    <a
      href={`/tools/${tool.slug}`}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(`/tools/${tool.slug}`);
      }}
      className={`nexa-card nexa-card-interactive group flex h-full flex-col justify-between rounded-2xl p-6 focus-visible:outline-2 ${
        featured ? 'md:p-7' : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/70 bg-[#060913] text-violet-300 transition-colors group-hover:border-violet-500/45 group-hover:text-blue-300">
            <ToolIcon name={tool.iconName} className="h-5 w-5" />
          </div>
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-violet-300"
            aria-hidden="true"
          />
        </div>

        <p className="mt-5 text-xs text-slate-400">
          {tool.category} <span aria-hidden="true">·</span> {tool.categorySubtitle}
        </p>

        <h3
          className={`mt-2 font-semibold text-slate-100 ${
            featured ? 'text-xl' : 'text-lg'
          }`}
        >
          {tool.name}
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
          {tool.description}
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-800/70 pt-4 text-xs">
        <span className="text-slate-500">Interactive workspace</span>
        <span className="font-medium text-violet-300 transition-colors group-hover:text-blue-300">
          Open tool
        </span>
      </div>
    </a>
  );
}
