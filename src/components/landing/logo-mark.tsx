/** The symbol alone. Decorative: the name always comes beside it or in the link's label. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 27.8 27.8" aria-hidden="true" className={className}>
      <rect width="27.8" height="27.8" fill="#0B68F7" />
      <path
        d="M-1 13.9H11.6L13.7 7.3L17.3 20.4L19.8 13.9H29"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
