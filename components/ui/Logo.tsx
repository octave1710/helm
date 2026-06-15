export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#0a0b0d" stroke="var(--accent)" strokeWidth="1.5" />
      <path d="M10 22V10M22 22V10M10 16h12" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="16" r="2.4" fill="var(--accent)" />
    </svg>
  );
}
