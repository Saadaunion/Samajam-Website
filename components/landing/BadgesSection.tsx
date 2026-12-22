import { useId } from "react";

interface BadgeItem {
  id: string;
  topText: string;
  bottomText: string;
  centerLabel: string;
  variant: "circle" | "dot" | "laurel" | "diamond";
}

const BADGES: BadgeItem[] = [
  {
    id: "saada",
    topText: "TEAM SAADA",
    bottomText: "HOUSE ONE",
    centerLabel: "S",
    variant: "circle",
  },
  {
    id: "usba",
    topText: "TEAM USBA",
    bottomText: "HOUSE TWO",
    centerLabel: "U.",
    variant: "dot",
  },
  {
    id: "asas",
    topText: "TEAM ASAS",
    bottomText: "HOUSE THREE",
    centerLabel: "A",
    variant: "laurel",
  },
  {
    id: "almaas",
    topText: "TEAM ALMAAS",
    bottomText: "HOUSE FOUR",
    centerLabel: "SAMAJAM",
    variant: "diamond",
  },
  {
    id: "tuesday",
    topText: "TUESDAY CYCLE",
    bottomText: "24 WEEKS",
    centerLabel: "CYCLE",
    variant: "diamond",
  },
  {
    id: "posters",
    topText: "POSTER STUDIO",
    bottomText: "TEMPLATES",
    centerLabel: "STUDIO",
    variant: "diamond",
  },
  {
    id: "analytics",
    topText: "LIVE ANALYTICS",
    bottomText: "83.3% AVG",
    centerLabel: "TRACK",
    variant: "diamond",
  },
];

function Medallion({ item }: { item: BadgeItem }) {
  const uid = useId();
  const topArcId = `${uid}-top`;
  const bottomArcId = `${uid}-bottom`;

  return (
    <div
      className="group relative flex h-[86px] w-[86px] shrink-0 items-center justify-center rounded-full bg-[#f5f5f5] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#efefef] sm:h-[96px] sm:w-[96px]"
      title={`${item.topText} — ${item.bottomText}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        <defs>
          {/* Upper arc (left -> top -> right) */}
          <path
            id={topArcId}
            d="M 16,50 A 34,34 0 1,1 84,50"
            fill="none"
          />
          {/* Lower arc (left -> bottom -> right) */}
          <path
            id={bottomArcId}
            d="M 14,52 A 36,36 0 0,0 86,52"
            fill="none"
          />
        </defs>

        {item.variant !== "laurel" && (
          <>
            <text
              fill="#111827"
              fontSize="7.4"
              fontWeight="600"
              letterSpacing="1.3"
            >
              <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
                {item.topText}
              </textPath>
            </text>
            <text
              fill="#374151"
              fontSize="6.8"
              fontWeight="600"
              letterSpacing="1.1"
            >
              <textPath
                href={`#${bottomArcId}`}
                startOffset="50%"
                textAnchor="middle"
              >
                {item.bottomText}
              </textPath>
            </text>
          </>
        )}

        {/* Center marks matching the reference medallions */}
        {item.variant === "circle" && (
          <g>
            <circle cx="50" cy="50" r="13.5" fill="#0f172a" />
            <text
              x="50"
              y="55"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="14"
              fontWeight="700"
            >
              {item.centerLabel}
            </text>
          </g>
        )}

        {item.variant === "dot" && (
          <text
            x="50"
            y="55.5"
            textAnchor="middle"
            fill="#0f172a"
            fontSize="18"
            fontWeight="800"
            letterSpacing="-0.5"
          >
            {item.centerLabel}
          </text>
        )}

        {item.variant === "laurel" && (
          <g>
            {/* Left & right laurel arcs */}
            <path
              d="M 30 62 C 21 52, 22 36, 33 28"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="2.5 3.5"
            />
            <path
              d="M 70 62 C 79 52, 78 36, 67 28"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="2.5 3.5"
            />
            <text
              x="50"
              y="48"
              textAnchor="middle"
              fill="#0f172a"
              fontSize="19"
              fontWeight="700"
              fontStyle="italic"
            >
              {item.centerLabel}
            </text>
            <text
              x="50"
              y="60"
              textAnchor="middle"
              fill="#0f172a"
              fontSize="7"
              letterSpacing="1.2"
            >
              ★★★★★
            </text>
            <text
              x="50"
              y="73"
              textAnchor="middle"
              fill="#374151"
              fontSize="6.6"
              fontWeight="600"
              letterSpacing="0.8"
            >
              {item.topText}
            </text>
          </g>
        )}

        {item.variant === "diamond" && (
          <g>
            <path
              d="M 38 40 L 54 34 L 60 39 L 44 45 Z"
              fill="#0f172a"
            />
            <path
              d="M 38 56 L 54 62 L 60 57 L 44 51 Z"
              fill="#0f172a"
            />
            <rect x="33" y="45" width="34" height="10" fill="#f5f5f5" />
            <text
              x="50"
              y="52.5"
              textAnchor="middle"
              fill="#0f172a"
              fontSize="6.6"
              fontWeight="800"
              letterSpacing="1.3"
            >
              {item.centerLabel}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function BadgesSection() {
  return (
    <section
      aria-label="Samajam highlights and teams"
      className="bg-white px-5 py-12 sm:px-8 sm:py-16 lg:px-12"
    >
      <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-center gap-4 sm:gap-5 lg:gap-6">
        {BADGES.map((item) => (
          <Medallion key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
