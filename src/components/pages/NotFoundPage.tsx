import { ArrowLeft } from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta';

interface NotFoundPageProps {
  onNavigate: (path: string) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  usePageMeta({
    title: 'Page Not Found – NEXA AI',
    description: 'The requested page could not be found on NEXA AI.',
    path: '/404',
  });

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <p className="font-mono text-sm font-medium text-violet-400">404</p>
      <h1 className="mt-3 text-3xl font-bold text-slate-50">Page not found</h1>
      <p className="mt-3 text-base text-slate-400">
        The link you followed may have moved or does not exist.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="nexa-btn-primary inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </a>
        <a
          href="/tools"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/tools');
          }}
          className="inline-flex h-11 items-center rounded-xl border border-slate-700 bg-slate-900 px-5 text-sm font-medium text-slate-100 hover:border-violet-500/50 whitespace-nowrap shrink-0"
        >
          Browse AI Tools
        </a>
      </div>
    </div>
  );
}
