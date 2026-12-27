import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { usePageMeta } from '../../hooks/usePageMeta';

interface AboutPageProps {
  onNavigate: (path: string) => void;
}

const ABOUT_IMAGE = '/src/assets/images/nexa_about_visual_1798367646101.jpg';

const PRINCIPLES = [
  {
    index: '01.',
    title: 'Conversation first',
    description:
      'NEXA AI puts a fast, distraction-free chat stage front and center with seven specialized writing tools built right into the composer.',
  },
  {
    index: '02.',
    title: 'Multilingual voice built in',
    description:
      'Speak naturally in English, Hindi, or Marathi with live speech synthesis, interruption support, and full chat history syncing.',
  },
  {
    index: '03.',
    title: 'Distinctive craft & privacy',
    description:
      'Server-side AI streaming keeps API keys strictly on the backend, while your conversations remain stored locally in your browser.',
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  usePageMeta({
    title: 'About Us – NEXA AI',
    description:
      'Learn about NEXA AI, our conversational design philosophy, multilingual voice mode, and secure server-side architecture.',
    path: '/about',
  });

  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="grid items-stretch gap-10 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-sm font-medium" style={{ color: 'var(--accent-brass)' }}>
            About NEXA AI
          </p>
          <h1
            className="nexa-display mt-2 text-3xl font-normal leading-tight sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            A calmer, sharper workspace for everyday AI conversations.
          </h1>
          <p
            className="mt-5 text-[15px] leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            NEXA AI brings streaming conversational AI, multilingual voice interaction,
            and seven focused writing tools—text drafting, summarizing, social captions,
            hashtags, YouTube titles, emails, and rewriting—into one cohesive studio.
          </p>
          <p
            className="mt-4 text-[15px] leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            Instead of cluttered dashboards or generic templates, switch seamlessly
            between Obsidian and Ivory themes, dictate in English, Hindi, or Marathi,
            and keep every thread organized by date.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--accent-brass)',
                color: 'var(--accent-brass-ink)',
              }}
            >
              Open NEXA Chat
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/contact');
              }}
              className="inline-flex h-11 items-center rounded-full border px-5 text-sm font-medium whitespace-nowrap shrink-0"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              Contact Us
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div
            className="relative h-full min-h-[260px] overflow-hidden rounded-2xl border"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {!imgFailed ? (
              <img
                src={ABOUT_IMAGE}
                alt="Architectural smoked glass blocks representing the unified NEXA AI workspace."
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[260px] items-center justify-center p-8 text-sm" style={{ color: 'var(--text-muted)' }}>
                NEXA AI · Conversational Workspace
              </div>
            )}
          </div>
        </div>
      </div>

      <section
        className="mt-16 border-t pt-12"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="nexa-display text-2xl font-normal" style={{ color: 'var(--text-primary)' }}>
          Design Principles
        </h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {PRINCIPLES.map((item) => (
            <div key={item.index} className="space-y-2">
              <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--accent-brass)' }}>
                {item.index}
              </span>
              <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
