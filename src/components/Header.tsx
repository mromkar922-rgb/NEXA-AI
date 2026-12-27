import { Menu, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NexaLogo } from './NexaLogo';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
}

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'AI Tools', path: '/tools' },
  { label: 'Voice AI', path: '/voice-ai' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

export function Header({ currentPath, onNavigate, onOpenSearch }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [currentPath]);

  const isActive = (linkPath: string) => {
    if (linkPath === '/') return currentPath === '/';
    if (linkPath === '/tools') {
      return currentPath === '/tools' || currentPath.startsWith('/tools/');
    }
    return currentPath === linkPath;
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/70 bg-[#060913]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2"
          aria-label="NEXA AI Home"
        >
          <NexaLogo />
        </a>

        {/* Zone 2: Primary navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link.path);
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(link.path);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative whitespace-nowrap shrink-0 py-1 transition-colors duration-150 ${
                  active
                    ? 'text-slate-100'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-gradient-to-r from-violet-500 to-blue-500"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Search trigger + mobile hamburger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search AI tools"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 text-sm text-slate-300 transition-colors hover:border-violet-500/50 hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span className="hidden lg:inline">Search</span>
            <kbd className="hidden lg:inline font-mono text-[11px] text-slate-500 ml-1">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-panel"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 text-slate-200 transition-colors hover:border-violet-500/50 md:hidden cursor-pointer"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <nav
          id="mobile-nav-panel"
          aria-label="Mobile navigation"
          className="border-t border-slate-800/80 bg-[#060913] px-4 py-4 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.path);
              return (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => {
                      e.preventDefault();
                      setMenuOpen(false);
                      onNavigate(link.path);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[44px] items-center rounded-lg px-3 text-base font-medium transition-colors ${
                      active
                        ? 'bg-violet-500/10 text-violet-200'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-slate-100'
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
