export function Logo() {
  return (
    <svg
      aria-hidden="true"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="currentColor"
    >
      <path d="M1 9L16 1L31 9L16 17ZM1 16L5 14L16 20L27 14L31 16L16 24ZM1 23L5 21L16 27L27 21L31 23L16 31Z" />
    </svg>
  );
}
export function Artwork() {
  const plate =
    "M-121 -6 L-12 -65 Q0 -71 12 -65 L121 -6 Q132 0 121 6 L12 65 Q0 71 -12 65 L-121 6 Q-132 0 -121 -6Z";
  const traces = [
    "M-112 -8l-50 -27h-56l-39 -21",
    "M-92 32l-72 39h-54",
    "M-70 40l-78 42v22",
    "M70 -40l81 -44h62",
    "M108 19l60 33h73",
    "M112 -5l82 -44h67",
    "M-79 -39l-84 -45v-20",
    "M82 34l64 35v29l50 27",
  ];
  return (
    <svg aria-hidden="true" className="art" viewBox="0 0 540 360" fill="none">
      <defs>
        <linearGradient id="surface" x1="0" x2="1" y1="0" y2=".6">
          <stop stopColor="#b2a1ff" />
          <stop offset=".36" stopColor="#8c71ff" />
          <stop offset="1" stopColor="#5732e7" />
        </linearGradient>
        <linearGradient id="face">
          <stop stopColor="#7752e9" />
          <stop offset=".48" stopColor="#6940f5" />
          <stop offset=".53" stopColor="#4724c9" />
          <stop offset="1" stopColor="#8666fa" />
        </linearGradient>
        <linearGradient id="glass" x2=".95" y2=".3">
          <stop stopColor="#faf8ff" />
          <stop offset=".5" stopColor="#d1c4ff" />
          <stop offset="1" stopColor="#f9f8ff" />
        </linearGradient>
        <linearGradient id="edge">
          <stop stopColor="#f9f6ff" />
          <stop offset=".48" stopColor="#d8cdff" />
          <stop offset=".52" stopColor="#b3a0f7" />
          <stop offset="1" stopColor="#f4edff" />
        </linearGradient>
        <pattern id="grid" width="32" height="18" patternUnits="userSpaceOnUse">
          <path
            d="M0 0L32 18M32 0L0 18"
            stroke="#fff"
            opacity=".38"
            strokeWidth=".65"
          />
        </pattern>
        <filter id="shadow" x="-60%" y="-70%" width="220%" height="260%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
      </defs>
      <g
        transform="translate(270 186)"
        stroke="var(--trace)"
        strokeWidth="1.15"
      >
        {traces.map((d, i) => (
          <path d={d} key={i} />
        ))}
        <path
          d="M-242 -13L-148 38M-171 -86L-97 -126L-26 -87M25 92L90 127L190 73M54 -115L194 -39"
          strokeDasharray="3 5"
        />
        {[
          [-218, 71],
          [-163, -104],
          [213, -84],
          [241, 52],
          [-148, 104],
          [196, 125],
          [-218, -35],
          [168, 52],
          [151, -84],
          [194, -49],
        ].map(([x, y], i) => (
          <circle
            cx={x}
            cy={y}
            r={i % 3 ? 3 : 4}
            key={i}
            fill={i % 3 ? "var(--bg)" : "#977bff"}
          />
        ))}
      </g>
      {[
        [-1, 0],
        [1, 1],
        [-1, 2],
        [1, 3],
      ].map(([s, i]) => (
        <path
          key={i}
          stroke="#9984f8"
          strokeWidth="1.4"
          d={
            "M" +
            (270 + s * (i < 2 ? 218 : 178)) +
            " " +
            [163, 66, 300, 280][i] +
            "h10m-5 -5v10"
          }
        />
      ))}
      <g transform="translate(270 0)">
        <path
          d={plate}
          transform="translate(0 270)"
          fill="#6038df"
          opacity=".25"
          filter="url(#shadow)"
        />
        {[244, 178, 112].map((y, i) => (
          <g key={y} transform={"translate(0 " + y + ")"}>
            <path
              d={plate}
              transform="translate(0 15)"
              fill={i === 2 ? "url(#face)" : "url(#edge)"}
              stroke={i === 2 ? "#5934dc" : "#ad99ef"}
            />
            <path
              d="M-126.5 0v15q0 3 6 6L-12 80Q0 86 12 80L121 21q5.5 -3 5.5 -6V0"
              fill={i === 2 ? "url(#face)" : "url(#edge)"}
              stroke={i === 2 ? "#6139e4" : "#b4a1f7"}
            />
            <path
              d={plate}
              fill={i === 2 ? "url(#surface)" : "url(#glass)"}
              stroke={i === 2 ? "#997dff" : "#bbaaf7"}
            />
            <path d={plate} fill="url(#grid)" opacity={i === 2 ? 0.3 : 0.85} />
            <path
              d={plate}
              transform="scale(.95)"
              stroke="#fff"
              strokeWidth="1"
              opacity={i === 2 ? 0.33 : 0.92}
            />
            {i < 2 && (
              <path
                d={plate}
                transform="translate(0 -20) scale(.8)"
                fill="#6642e9"
                opacity=".43"
                filter="url(#shadow)"
              />
            )}
            <g
              transform="matrix(1 -.545 0 1 77 36)"
              fill={i === 2 ? "white" : "#8c6bfe"}
            >
              <rect width="14" height="3" rx="1.5" />
              <rect x="18" width="5" height="3" rx="1.5" />
              <rect x="26" width="5" height="3" rx="1.5" />
            </g>
          </g>
        ))}
        <g
          transform="matrix(1 .54 -1 .54 0 112)"
          stroke="white"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M-18 -14L-32 0L-18 14M18 -14L32 0L18 14M6 -20L-6 20" />
        </g>
      </g>
    </svg>
  );
}
