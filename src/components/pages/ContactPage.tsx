import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';
import { useState } from 'react';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  validateContactForm,
  type ContactFormInput,
} from '../../utils/toolLogic';

interface ContactPageProps {
  onNavigate: (path: string) => void;
}

const INITIAL_FORM: ContactFormInput = {
  name: '',
  email: '',
  subject: '',
  message: '',
};

export function ContactPage({ onNavigate }: ContactPageProps) {
  usePageMeta({
    title: 'Contact Us – NEXA AI',
    description:
      'Send feedback, tool suggestions, or questions to the NEXA AI team.',
    path: '/contact',
  });

  const [form, setForm] = useState<ContactFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ContactFormInput, string>>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    id: string;
    message: string;
  } | null>(null);

  const handleChange = (field: keyof ContactFormInput, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (serverError) setServerError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setConfirmation(null);

    const validation = validateContactForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
        error?: string;
        errors?: Partial<Record<keyof ContactFormInput, string>>;
      };

      if (!response.ok) {
        if (data.errors) setErrors(data.errors);
        setServerError(data.error || 'Could not submit your message. Please try again.');
        return;
      }

      setConfirmation({
        id: data.id || 'recorded',
        message: data.message || 'Your message has been received.',
      });
      setForm(INITIAL_FORM);
    } catch {
      setServerError('Unable to reach the server right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-sm font-medium" style={{ color: 'var(--accent-brass)' }}>
            Get in touch
          </p>
          <h1
            className="nexa-display mt-2 text-3xl font-normal sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Contact Us
          </h1>
          <p
            className="mt-4 text-[15px] leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            Share feedback, feature ideas, or questions about NEXA AI chat, voice mode,
            and specialized writing tools.
          </p>

          <div
            className="mt-8 space-y-4 border-t pt-6 text-sm"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            <p>
              Prefer jumping straight back in?{' '}
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="underline underline-offset-2"
                style={{ color: 'var(--accent-brass)' }}
              >
                Open NEXA Chat
              </a>
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-5 rounded-2xl border p-6 sm:p-8"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {confirmation && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border p-4 text-sm"
                style={{
                  borderColor: 'var(--accent-mint)',
                  backgroundColor: 'var(--bg-mint-soft)',
                  color: 'var(--text-primary)',
                }}
              >
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0"
                  style={{ color: 'var(--accent-mint)' }}
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">Message received (Ref: {confirmation.id})</p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {confirmation.message}
                  </p>
                </div>
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border p-4 text-sm"
                style={{
                  borderColor: 'var(--accent-danger)',
                  backgroundColor: 'var(--bg-danger-soft)',
                  color: 'var(--accent-danger)',
                }}
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p>{serverError}</p>
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="block text-sm font-medium">
                  Full name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="Your name"
                  className="mt-2 h-11 w-full rounded-xl border px-3.5 text-sm outline-none"
                  style={inputStyle}
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs" style={{ color: 'var(--accent-danger)' }}>
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-sm font-medium">
                  Email address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="you@example.com"
                  className="mt-2 h-11 w-full rounded-xl border px-3.5 text-sm outline-none"
                  style={inputStyle}
                />
                {errors.email && (
                  <p className="mt-1.5 text-xs" style={{ color: 'var(--accent-danger)' }}>
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-sm font-medium">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                value={form.subject}
                onChange={(e) => handleChange('subject', e.target.value)}
                placeholder="How can we help?"
                className="mt-2 h-11 w-full rounded-xl border px-3.5 text-sm outline-none"
                style={inputStyle}
              />
              {errors.subject && (
                <p className="mt-1.5 text-xs" style={{ color: 'var(--accent-danger)' }}>
                  {errors.subject}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-sm font-medium">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={form.message}
                onChange={(e) => handleChange('message', e.target.value)}
                placeholder="Share details about your question or suggestion..."
                className="mt-2 w-full rounded-xl border p-3.5 text-sm leading-relaxed outline-none"
                style={inputStyle}
              />
              {errors.message && (
                <p className="mt-1.5 text-xs" style={{ color: 'var(--accent-danger)' }}>
                  {errors.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-brass)',
                color: 'var(--accent-brass-ink)',
              }}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send Message
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
