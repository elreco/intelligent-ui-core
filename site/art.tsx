import { memo } from "react";

import mark from "../brand/mark.svg?inline";
import darkMark from "../brand/mark-dark.svg?inline";

export function Logo({ dark }: { dark: boolean }) {
  return <img width="34" height="34" src={dark ? darkMark : mark} alt="" />;
}

// A folded, ruled surface. Its edges share the same horizontal axis at the folds.
export const Wave = memo(function Wave({ variant }: { variant: number }) {
  const bend = [0, 24, -19, 10][variant + 1] ?? 0;
  return (
    <svg
      viewBox="0 0 800 200"
      className="wave"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wave-ink" x1="0" x2="1" y1="0" y2="0">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset=".18" stopColor="currentColor" stopOpacity=".4" />
          <stop offset=".46" stopColor="currentColor" stopOpacity=".96" />
          <stop offset=".88" stopColor="currentColor" stopOpacity=".88" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".2" />
        </linearGradient>
      </defs>
      {Array.from({ length: 49 }, (_, i) => {
        const f = i / 48,
          b = Math.sin(Math.PI * f);
        return (
          <path
            key={i}
            stroke="url(#wave-ink)"
            strokeWidth={1.12}
            d={`M-8 ${143 - 55 * f} C105 ${68 - 25 * f} ${151 + 88 * f} ${184 + 10 * f} ${248 + 51 * f} ${113 - 44 * f + b * 18}
 S ${377 + 49 * f} ${-54 + 324 * f - b * 50 + bend}, ${499 + 32 * f} ${90 + 40 * f - b * 42}
 S ${627 + 12 * f} ${222 - 322 * f + b * 10 - bend}, 824 ${45 + 120 * f}`}
          />
        );
      })}
    </svg>
  );
});
