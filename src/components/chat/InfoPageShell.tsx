import { ArrowLeft, Moon, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import type { NexaTheme } from '../../hooks/useTheme';
import { NexaLogo } from '../NexaLogo';

interface InfoPageShellProps {
  theme: NexaTheme;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  children: ReactNode;
}

export function InfoPageShell({
  theme,
  onToggleTheme,
  onNavigate,
  children,
}: InfoPageShellProps) {
  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <header
        className="sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 backdrop-blur-md sm:px-6"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-canvas)',
        }}
      >
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center"
        >
          <NexaLogo compact />
        </a>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {theme === 'obsidian' ? (
              <Sun className="h-4 w-4" style={{ color: 'var(--accent-brass)' }} aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" style={{ color: 'var(--accent-brass)' }} aria-hidden="true" />
            )}
          </button>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to chat
          </a>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer
        className="border-t px-4 py-6 text-center text-xs sm:px-6"
        style={{
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <span>&copy; {new Date().getFullYear()} NEXA AI. Your AI Toolkit. One Smart Place.</span>
          <div className="flex items-center gap-4">
            {[
              { label: 'About', path: '/about' },
              { label: 'Contact', path: '/contact' },
              { label: 'Privacy', path: '/privacy-policy' },
              { label: 'Terms', path: '/terms' },
            ].map((l) => (
              <a
                key={l.path}
                href={l.path}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(l.path);
                }}
                className="hover:underline"
              >
                {l.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
