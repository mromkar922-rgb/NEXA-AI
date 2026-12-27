import { CheckCircle2, Info } from 'lucide-react';
import type { BackendStatus } from '../hooks/useBackendStatus';

interface StatusBannerProps {
  status: BackendStatus;
}

export function StatusBanner({ status }: StatusBannerProps) {
  if (status.loading) {
    return (
      <div
        role="status"
        className="flex items-center gap-3 rounded-xl border border-slate-800/90 bg-[#0C1222]/80 px-4 py-3 text-sm text-slate-400"
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full bg-violet-400/70 animate-pulse"
          aria-hidden="true"
        />
        <p>Checking AI backend connection…</p>
      </div>
    );
  }

  if (status.connected) {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-blue-100"
      >
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-100">Live backend connected:</span>{' '}
          Requests are sent securely to the server-side Gemini endpoint.
        </p>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-violet-500/25 bg-violet-500/10 px-4 py-3 text-sm text-slate-200"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
      <p className="leading-relaxed">
        <span className="font-semibold text-slate-100">Preview mode · Backend not connected:</span>{' '}
        All inputs, validation, option selectors, prompt previews, and copy actions work. Live AI
        results will appear once a secure server-side Gemini backend is connected—no fake outputs
        are displayed.
      </p>
    </div>
  );
}
