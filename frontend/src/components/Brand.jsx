export function LogoMark({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 to-brand-900 text-cream-50 ring-1 ring-brand-500/30 shadow-sm ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="h-[68%] w-[68%]" fill="none">
        <path
          d="M6.5 14.5 16 6.5l9.5 8"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10.25 14.5 16 25l5.75-10.5"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="14.25" y="11.75" width="3.5" height="3.5" rx="0.9" fill="#80ba9c" />
      </svg>
    </span>
  );
}

export function Logo({ tone = 'dark', className = '', markClassName = 'h-9 w-9' }) {
  const word = tone === 'light' ? 'text-cream-50' : 'text-ink';
  const sub = tone === 'light' ? 'text-cream-200/70' : 'text-brand-700/60';
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={markClassName} />
      <span className="leading-tight">
        <span className={`block font-display text-lg font-semibold tracking-tight ${word}`}>
          Vasati
        </span>
        <span className={`block text-[10px] font-medium uppercase tracking-[0.14em] ${sub}`}>
          Property ledger
        </span>
      </span>
    </span>
  );
}
