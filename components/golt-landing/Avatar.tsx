type AvatarStyle =
  | "short"
  | "curly"
  | "beard"
  | "glasses"
  | "long"
  | "side";

type AvatarPalette = {
  bg: string;
  halo: string;
  skin: string;
  skinShade: string;
  hair: string;
  shirt: string;
  style: AvatarStyle;
};

const PALETTES: Record<number, AvatarPalette> = {
  1: {
    bg: "#e7e0d6",
    halo: "#f4eee6",
    skin: "#e9b98f",
    skinShade: "#d79e73",
    hair: "#35251b",
    shirt: "#2f3b34",
    style: "beard",
  },
  2: {
    bg: "#e7e3dd",
    halo: "#f5f2ed",
    skin: "#f2c9a8",
    skinShade: "#e0b08c",
    hair: "#c79f56",
    shirt: "#e9e3d9",
    style: "long",
  },
  3: {
    bg: "#dfe5e2",
    halo: "#eef3f0",
    skin: "#dfa67c",
    skinShade: "#c98d63",
    hair: "#241b16",
    shirt: "#22323f",
    style: "glasses",
  },
  4: {
    bg: "#e9e2dc",
    halo: "#f6f0ea",
    skin: "#f4d0b4",
    skinShade: "#e2b696",
    hair: "#4b3526",
    shirt: "#d9d2c6",
    style: "curly",
  },
  5: {
    bg: "#e4e4df",
    halo: "#f2f2ec",
    skin: "#a96f49",
    skinShade: "#8e5836",
    hair: "#171310",
    shirt: "#394033",
    style: "short",
  },
  6: {
    bg: "#eae5df",
    halo: "#f6f2ec",
    skin: "#c2885f",
    skinShade: "#a86f49",
    hair: "#2c211a",
    shirt: "#e6dfd4",
    style: "side",
  },
};

type AvatarProps = {
  variant?: number;
  className?: string;
  alt?: string;
};

/**
 * Tiny illustrated portraits. They are intentionally drawn with flat SVG
 * shapes so the landing page stays fully self-contained (no remote images).
 */
export function Avatar({
  variant = 1,
  className = "h-8 w-8",
  alt,
}: AvatarProps) {
  const p = PALETTES[variant] ?? PALETTES[1];

  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden rounded-full ${className}`}
      style={{ backgroundColor: p.bg }}
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full">
        <rect width="64" height="64" fill={p.bg} />
        <circle cx="32" cy="27" r="22" fill={p.halo} />

        {p.style === "long" || p.style === "curly" ? (
          <path
            d="M13 40c-2.5-14.5 5.5-26 19-26s21.5 11.5 19 26v14H13Z"
            fill={p.hair}
          />
        ) : null}

        {/* shoulders */}
        <path
          d="M5 64c1.5-12.5 11.4-19 27-19s25.5 6.5 27 19Z"
          fill={p.shirt}
        />
        <path
          d="M24.5 45.5h15l-1.4 6.5c-.8 3.6-3.1 5.5-6.1 5.5s-5.3-1.9-6.1-5.5Z"
          fill={p.skinShade}
        />

        {/* neck + head */}
        <rect x="27" y="35" width="10" height="12" rx="4" fill={p.skinShade} />
        <ellipse cx="32" cy="28" rx="13" ry="14.2" fill={p.skin} />
        <ellipse cx="19.6" cy="30" rx="2.4" ry="3.6" fill={p.skinShade} opacity=".55" />
        <ellipse cx="44.4" cy="30" rx="2.4" ry="3.6" fill={p.skinShade} opacity=".55" />

        {/* hair */}
        {p.style === "short" || p.style === "glasses" ? (
          <path
            d="M18.6 27.4c-.6-9.2 5.4-16 13.4-16s14 6.8 13.4 16c-.2 2.6-1.2 4-2 3.1-.8-6.2-4.9-9.6-11.4-9.6s-10.6 3.4-11.4 9.6c-.8.9-1.8-.5-2-3.1Z"
            fill={p.hair}
          />
        ) : null}
        {p.style === "beard" ? (
          <>
            <path
              d="M18.5 27c-.4-8.9 5.6-15.6 13.5-15.6S45.9 18.1 45.5 27c-.2 2.5-1.1 3.7-1.9 2.9-.8-5.8-5-9.1-11.6-9.1s-10.8 3.3-11.6 9.1c-.8.8-1.7-.4-1.9-2.9Z"
              fill={p.hair}
            />
            <path
              d="M20 29c0 9.7 4.7 15 12 15s12-5.3 12-15c-1.8 6-6.1 9-12 9s-10.2-3-12-9Z"
              fill={p.hair}
              opacity=".92"
            />
          </>
        ) : null}
        {p.style === "side" ? (
          <path
            d="M18.4 28.6c-.4-8.5 4-16.6 13.6-16.6 8.3 0 13.9 5.6 13.6 15.4-.9-4.4-3.2-7-7-8.7-4.8 3.4-11.2 4-18.4 2.9-.6 2.8-.9 5.2-1.8 7Z"
            fill={p.hair}
          />
        ) : null}
        {p.style === "long" ? (
          <path
            d="M17.8 28.4c-.2-9.4 5.6-16.4 14.2-16.4s14.4 7 14.2 16.4c-.7-5.5-3.3-8.5-8.1-10.3-4.1 3.1-9.5 3.4-14.5 2.4-3.2 1.4-5 4.2-5.8 7.9Z"
            fill={p.hair}
          />
        ) : null}
        {p.style === "curly" ? (
          <>
            <path
              d="M17.6 28.2c-.3-9.1 5.7-15.9 14.4-15.9s14.7 6.8 14.4 15.9c-.8-5.1-3.4-8.2-8.3-9.6-4.4 3-9.8 3.3-14.7 2.2-3.2 1.4-5 4.1-5.8 7.4Z"
              fill={p.hair}
            />
            <g fill={p.hair}>
              <circle cx="17.6" cy="23" r="3.4" />
              <circle cx="22.4" cy="16.2" r="4.2" />
              <circle cx="30.6" cy="13.6" r="4.4" />
              <circle cx="39.6" cy="15.6" r="4.3" />
              <circle cx="45.4" cy="22" r="3.5" />
              <circle cx="46.2" cy="30.6" r="3" />
              <circle cx="17.4" cy="31.4" r="3" />
            </g>
          </>
        ) : null}

        {/* brows + eyes */}
        <path d="M24.6 25.1c1.1-.8 2.6-.8 3.7 0" stroke={p.hair} strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <path d="M35.7 25.1c1.1-.8 2.6-.8 3.7 0" stroke={p.hair} strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <circle cx="26.7" cy="28.6" r="1.25" fill="#241a14" />
        <circle cx="37.3" cy="28.6" r="1.25" fill="#241a14" />
        <circle cx="27.1" cy="28.2" r=".38" fill="#fff" opacity=".8" />
        <circle cx="37.7" cy="28.2" r=".38" fill="#fff" opacity=".8" />

        {/* nose + smile */}
        <path d="M32 29.4v3.1" stroke={p.skinShade} strokeWidth="1.1" strokeLinecap="round" />
        <path
          d="M27.8 35.2c1.8 1.9 6.6 1.9 8.4 0"
          stroke="#7d4534"
          strokeWidth="1.15"
          strokeLinecap="round"
          fill="none"
        />

        {p.style === "glasses" ? (
          <g stroke="#20272b" strokeWidth="1.4" fill="none">
            <rect x="22.4" y="25.6" width="8.6" height="6.2" rx="2.6" />
            <rect x="33" y="25.6" width="8.6" height="6.2" rx="2.6" />
            <path d="M31 28.4h2" />
            <path d="M22.4 27.3l-2.6-.9M41.6 27.3l2.6-.9" strokeLinecap="round" />
          </g>
        ) : null}
      </svg>
    </span>
  );
}
