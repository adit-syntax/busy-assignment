export function LogoMark({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-brand-700 text-cream-50 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="h-[62%] w-[62%]" fill="none">
        <path
          d="M7 17.5 16 9l9 8.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10.5 16v7.5h11V16"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M16 23.5v-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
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
