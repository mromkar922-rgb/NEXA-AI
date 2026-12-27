interface NexaLogoProps {
  className?: string;
  compact?: boolean;
}

export function NexaMark({ size = 26, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        width="64"
        height="64"
        rx="16"
        fill="var(--bg-surface)"
        stroke="var(--accent-brass)"
        strokeOpacity="0.52"
        strokeWidth="2.5"
      />
      <path
        d="M18 44V20l14 14L46 20v24"
        stroke="var(--accent-brass)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 14v7M32 43v7"
        stroke="var(--accent-mint)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="34" r="2.8" fill="var(--text-primary)" />
    </svg>
  );
}

export function NexaLogo({ className = '', compact = false }: NexaLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <NexaMark size={compact ? 24 : 28} />
      <span
        className="nexa-display inline-flex items-baseline gap-1 text-[18px] font-medium whitespace-nowrap"
        style={{ color: 'var(--text-primary)' }}
      >
        <span>NEXA</span>
        <span style={{ color: 'var(--accent-brass)' }}>AI</span>
      </span>
    </span>
  );
}
