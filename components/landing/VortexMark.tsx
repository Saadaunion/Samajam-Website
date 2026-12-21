type VortexMarkProps = {
  className?: string;
  tone?: "lime" | "ink";
};

/**
 * The eight-petal Vortex rosette.
 */
export function VortexMark({
  className = "h-8 w-8",
  tone = "lime",
}: VortexMarkProps) {
  const petal = tone === "lime" ? "#e9fa7f" : "#141b17";
  const core = tone === "lime" ? "#0b1210" : "#f7f9f2";

  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="16" fill="#0b1210" />
      <g fill={petal}>
        {Array.from({ length: 8 }).map((_, i) => (
          <ellipse
            key={i}
            cx="16"
            cy="9.4"
            rx="2.15"
            ry="5.3"
            transform={`rotate(${i * 45} 16 16)`}
          />
        ))}
      </g>
      <circle cx="16" cy="16" r="2.5" fill={core} />
    </svg>
  );
}
