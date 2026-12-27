import { usePageMeta } from '../../hooks/usePageMeta';

interface LegalSection {
  heading: string;
  body: string[];
}

interface LegalPageProps {
  variant: 'privacy' | 'terms';
  onNavigate: (path: string) => void;
}

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    heading: '1. Overview',
    body: [
      'NEXA AI is designed to keep your workspace fast and minimal, without mandatory login walls, tracking cookies, or third-party ad networks.',
    ],
  },
  {
    heading: '2. Conversations & tool inputs',
    body: [
      'Your chat threads stay stored locally in your browser. When you send a message or use Voice Mode, it is forwarded through our secure server routes for stateless AI processing.',
      'Avoid submitting sensitive personal data, passwords, payment details, or confidential legal/medical records.',
    ],
  },
  {
    heading: '3. Microphone access',
    body: [
      'Microphone access is requested only when you tap Dictate or start Voice Mode. Audio streams stop immediately when you end listening or close Voice Mode.',
    ],
  },
  {
    heading: '4. API keys & security',
    body: [
      'API keys are never embedded in client-side code or browser storage. All AI requests are handled server-side.',
    ],
  },
];

const TERMS_SECTIONS: LegalSection[] = [
  {
    heading: '1. Service description',
    body: [
      'NEXA AI provides a conversational workspace with streaming AI replies, English/Hindi/Marathi voice support, and seven built-in writing and content tools.',
    ],
  },
  {
    heading: '2. Acceptable use',
    body: [
      'Use NEXA AI only for lawful purposes. Do not attempt to overload backend endpoints or submit harmful, infringing, or deceptive material.',
    ],
  },
  {
    heading: '3. Reviewing generated output',
    body: [
      'AI responses can occasionally be inaccurate. Always verify important details before publishing, sharing, or acting on generated content.',
    ],
  },
  {
    heading: '4. Availability',
    body: [
      'NEXA AI is provided on an "as is" basis without warranties of uninterrupted availability or suitability for specific legal, medical, or financial decisions.',
    ],
  },
];

export function LegalPage({ variant }: LegalPageProps) {
  const isPrivacy = variant === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms and Conditions';
  const path = isPrivacy ? '/privacy-policy' : '/terms';
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  usePageMeta({
    title: `${title} – NEXA AI`,
    description: isPrivacy
      ? 'Read how NEXA AI handles local chat history, microphone permissions, and server-side processing.'
      : 'Review the terms and conditions for using NEXA AI.',
    path,
  });

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <header
        className="border-b pb-8"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <h1
          className="nexa-display text-3xl font-normal sm:text-4xl"
          style={{ color: 'var(--text-primary)' }}
        >
          {title}
        </h1>
        <p className="mt-3 text-sm" style={{ color: 'var(--text-muted)' }}>
          Last updated: December 2026
        </p>
      </header>

      <div className="mt-10 space-y-9">
        {sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              {section.heading}
            </h2>
            {section.body.map((paragraph, idx) => (
              <p
                key={idx}
                className="text-[15px] leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
    </article>
  );
}
