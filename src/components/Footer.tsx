import { TOOLS } from '../data/tools';
import { NexaLogo } from './NexaLogo';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const currentYear = new Date().getFullYear();

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="border-t border-slate-800/80 bg-[#050710]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <a
              href="/"
              onClick={(e) => handleNav(e, '/')}
              className="inline-flex items-center"
              aria-label="NEXA AI Home"
            >
              <NexaLogo />
            </a>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Your AI Toolkit. One Smart Place. Focused writing, summarizing,
              caption, hashtag, title, and email tools designed for clean daily
              workflows.
            </p>
            <p className="text-xs text-slate-500">
              Built for fast writing workflows and natural multilingual voice
              conversations.
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-200">AI Tools</h2>
            <ul className="space-y-2 text-sm text-slate-400">
              {TOOLS.map((tool) => (
                <li key={tool.id}>
                  <a
                    href={`/tools/${tool.slug}`}
                    onClick={(e) => handleNav(e, `/tools/${tool.slug}`)}
                    className="transition-colors hover:text-slate-100"
                  >
                    {tool.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-6">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-200">Platform</h2>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <a
                    href="/"
                    onClick={(e) => handleNav(e, '/')}
                    className="transition-colors hover:text-slate-100"
                  >
                    Home
                  </a>
                </li>
                <li>
                  <a
                    href="/tools"
                    onClick={(e) => handleNav(e, '/tools')}
                    className="transition-colors hover:text-slate-100"
                  >
                    All AI Tools
                  </a>
                </li>
                <li>
                  <a
                    href="/voice-ai"
                    onClick={(e) => handleNav(e, '/voice-ai')}
                    className="transition-colors hover:text-slate-100"
                  >
                    NEXA Voice AI
                  </a>
                </li>
                <li>
                  <a
                    href="/about"
                    onClick={(e) => handleNav(e, '/about')}
                    className="transition-colors hover:text-slate-100"
                  >
                    About Us
                  </a>
                </li>
                <li>
                  <a
                    href="/contact"
                    onClick={(e) => handleNav(e, '/contact')}
                    className="transition-colors hover:text-slate-100"
                  >
                    Contact Us
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-200">Legal</h2>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <a
                    href="/privacy-policy"
                    onClick={(e) => handleNav(e, '/privacy-policy')}
                    className="transition-colors hover:text-slate-100"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="/terms"
                    onClick={(e) => handleNav(e, '/terms')}
                    className="transition-colors hover:text-slate-100"
                  >
                    Terms &amp; Conditions
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-slate-800/70 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {currentYear} NEXA AI. All rights reserved.</p>
          <p>Your AI Toolkit. One Smart Place.</p>
        </div>
      </div>
    </footer>
  );
}
