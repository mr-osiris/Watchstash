type LogoProps = {
  size?: number | string;
  className?: string;
};

/**
 * Watchstash Logo Mark:
 * A cobalt play triangle resting on an ink stash tray,
 * set on a tangerine square tile with a crisp neo-brutalist ink border.
 */
export function Logo({ size = 32, className = "" }: LogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="Watchstash Logo"
    >
      {/* Tangerine Tile */}
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        fill="var(--accent, #FF9F45)"
        stroke="var(--ink, #0C1233)"
        strokeWidth="2.5"
      />
      {/* Cobalt Play Triangle */}
      <path
        d="M11 6.5 L22 12 L11 17.5 Z"
        fill="var(--brand, #2F4BFF)"
        stroke="var(--ink, #0C1233)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Stash Tray Bars */}
      <path
        d="M6 22.5 H26 M9 26.5 H23"
        stroke="var(--ink, #0C1233)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
