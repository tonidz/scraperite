export function StorefrontBagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 8V6.5a3 3 0 016 0V8" />
      <path d="M4.5 8h15l-1.2 11.2a2 2 0 01-2 1.8H7.7a2 2 0 01-2-1.8z" />
      <path d="M8 12.6h8v2.8l-1 1.6H9l-1-1.6z" fill="#F26B1D" stroke="none" />
    </svg>
  );
}

export function StorefrontAccountIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="7.6" r="3.6" />
      <path d="M5 18c1.3-3.4 4-5 7-5s5.7 1.6 7 5" />
      <path d="M4 21.6c5.2-1.2 10.6-1.2 16-.3" stroke="#F26B1D" strokeWidth="2.4" />
    </svg>
  );
}
