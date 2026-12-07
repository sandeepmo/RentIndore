export function LogoMark({ size = 38 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="logo-mark">
      <rect width="48" height="48" rx="14" fill="#142B4A" />
      <path
        d="M24 8c-6.9 0-12 5.2-12 11.9 0 8.7 12 19.1 12 19.1s12-10.4 12-19.1C36 13.2 30.9 8 24 8Z"
        fill="#16B8A6"
      />
      <path d="m17.8 24.2 6.2-5.6 6.2 5.6v4.2a1 1 0 0 1-1 1h-3.1v-4.2h-4.2v4.2h-3.1a1 1 0 0 1-1-1v-4.2Z" fill="#142B4A" />
    </svg>
  );
}

export default function Logo({ light = false, compact = false }) {
  return (
    <span className={`logo ${light ? "logo--light" : ""}`}>
      <LogoMark size={compact ? 32 : 38} />
      {!compact && (
        <span className="logo__word">
          Rent<span>Indore</span>
          <span className="logo__dot" />
        </span>
      )}
    </span>
  );
}
