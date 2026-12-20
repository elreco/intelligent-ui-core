import {
  useId,
  useState,
  useRef,
  type ReactNode,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { evaluate, type Session, type Change, type Spec } from "./core.js";
export * from "./core.js";

export const format = (n: number, u: string) =>
  (u === "$" ? "$" : "") +
  n.toLocaleString("en-US", { maximumFractionDigits: 2 }) +
  (["", "$"].includes(u) ? "" : (u === "%" ? "" : " ") + u);
type Props = {
  session: Session;
  onChange: (event: Change, replaceLast: boolean) => unknown;
  disabled?: boolean;
  renderControls?: (inputs: ReactNode) => ReactNode;
};
type Input = Spec["inputs"][number];

function Field({
  f,
  value,
  disabled,
  onChange,
}: { f: Input; value: number } & Pick<Props, "disabled" | "onChange">) {
  const [edit, setEdit] = useState<string | null>(null);
  const drag = useRef<boolean | null>(null);
  const id = useId();
  const unit = f.unit === "years" ? "yr" : f.unit;
  const percent = (100 * (value - f.min)) / (f.max - f.min);
  return (
    <div className="iui-field">
      <div className="iui-row">
        <label htmlFor={id}>{f.label}</label>
        <input
          aria-label={f.label + " value"}
          className="iui-edit"
          inputMode={f.min < 0 ? "text" : "numeric"}
          disabled={disabled}
          title={`Enter a value between ${f.min} and ${f.max} in steps of ${f.step}`}
          value={edit ?? format(value, f.unit)}
          onFocus={(e) => {
            const input = e.currentTarget;
            setEdit(String(value));
            requestAnimationFrame(() => {
              if (document.activeElement === input) input.select();
            });
          }}
          onChange={(e) => setEdit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              e.currentTarget.value = String(value);
              e.currentTarget.blur();
            }
          }}
          onBlur={(e) => {
            let text = e.currentTarget.value.trim();
            setEdit(null);
            if (text && Number(text) !== value)
              onChange({ id: f.id, value: Number(text) }, false);
          }}
        />
      </div>
      <input
        type="range"
        id={id}
        min={f.min}
        max={f.max}
        step={f.step}
        value={value}
        disabled={disabled}
        aria-label={f.label}
        aria-valuetext={format(value, f.unit)}
        style={{ "--progress": percent + "%" } as CSSProperties}
        onPointerDown={(e) => {
          drag.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={() => {
          drag.current = null;
        }}
        onChange={(e) => {
          const ok = onChange(
            { id: f.id, value: e.target.valueAsNumber },
            drag.current === true,
          );
          if (drag.current !== null && ok !== false) drag.current = true;
        }}
      />
      <div className="iui-limits" aria-hidden="true">
        <span>{format(f.min, unit)}</span>
        <span>{format(f.max, unit)}</span>
      </div>
    </div>
  );
}

function ticksFor(points: number[]) {
  const max = Math.max(0, ...points),
    min = Math.min(0, ...points);
  const rough = Math.max((max - min || 1) / 4, 1e-300);
  const scale = 10 ** Math.floor(Math.log10(rough));
  const step =
    ([1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(
      (v) => v * scale >= rough,
    ) ?? 10) * scale;
  const bottom = Math.floor(min / step),
    top = Math.ceil(max / step) || (min < 0 ? 0 : 4);
  return Array.from({ length: top - bottom + 1 }, (_, i) => (top - i) * step);
}
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});
function Plot({
  spec: s,
  points,
  total,
}: {
  spec: Spec;
  points: number[];
  total: number;
}) {
  const [hover, setHover] = useState<number>();
  const [table, setTable] = useState(false);
  const uid = useId();
  const end = points.length - 1;
  const cursor = Math.min(hover ?? end, end);
  const levels = ticksFor(points);
  const hi = levels[0],
    lo = levels.at(-1)!;
  const y = (n: number) => (100 * (hi - n)) / (hi - lo);
  const x = (i: number) => (100 * i) / end;
  const line = points
    .map((n, i) => (i ? "L" : "M") + x(i) + " " + y(n))
    .join(" ");
  const ticks = [
    ...new Set(Array.from({ length: 6 }, (_, i) => Math.round((end * i) / 5))),
  ];
  const unit = s.result.unit;
  function scrub(e: KeyboardEvent) {
    const next = (
      {
        ArrowLeft: cursor - 1,
        ArrowDown: cursor - 1,
        ArrowRight: cursor + 1,
        ArrowUp: cursor + 1,
        Home: 0,
        End: end,
      } as Record<string, number>
    )[e.key];
    if (typeof next === "number") {
      e.preventDefault();
      setHover(Math.min(end, Math.max(0, next)));
    }
  }
  return (
    <div className="iui-plot">
      <div className="iui-head">
        <div>
          <div className="iui-caption">{s.result.label}</div>
          <output aria-live="polite">{format(total, unit)}</output>
        </div>
        <div className="iui-modes">
          {["Chart", "Table"].map((name, i) => (
            <button
              key={i}
              type="button"
              aria-label={name}
              title={name}
              aria-pressed={i === Number(table)}
              onClick={() => {
                setTable(!!i);
                setHover(undefined);
              }}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                {i === 0 ? (
                  <path d="M2 3v14h16M5 12l4-5 4 3 5-7" />
                ) : (
                  <>
                    <rect x="2" y="3" width="16" height="14" rx="2" />
                    <path d="M2 8h16M2 12.5h16M8 8v9" />
                  </>
                )}
              </svg>
            </button>
          ))}
        </div>
      </div>
      {table ? (
        <div className="iui-table" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>{s.axis}</th>
                <th>
                  {s.result.label} {unit}
                </th>
              </tr>
            </thead>
            <tbody>
              {points.map((v, i) => (
                <tr key={i}>
                  <td>{i}</td>
                  <td>{format(v, unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="iui-chart">
          <div className="iui-y" aria-hidden="true">
            {levels.map((n, i) => (
              <span key={i}>
                {unit === "$" ? "$" : ""}
                {Math.abs(n) < 0.01 && n !== 0
                  ? n.toExponential(1)
                  : compact.format(n)}
                {unit === "%" ? "%" : ""}
              </span>
            ))}
          </div>
          <div
            className="iui-graph"
            role="slider"
            aria-label={s.result.label + " by " + s.axis.toLowerCase()}
            tabIndex={0}
            aria-valuemin={0}
            aria-valuemax={end}
            aria-valuenow={cursor}
            aria-valuetext={
              s.axis + " " + cursor + ", " + format(points[cursor], unit)
            }
            onKeyDown={scrub}
            onBlur={() => setHover(undefined)}
            onPointerLeave={(e) => {
              if (e.pointerType !== "touch") setHover(undefined);
            }}
            onPointerDown={(e) => {
              e.currentTarget.focus({ preventScroll: true });
              const box = e.currentTarget.getBoundingClientRect();
              setHover(
                Math.min(
                  end,
                  Math.max(
                    0,
                    Math.round(((e.clientX - box.left) * end) / box.width),
                  ),
                ),
              );
            }}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              setHover(
                Math.min(
                  end,
                  Math.max(
                    0,
                    Math.round(((e.clientX - box.left) * end) / box.width),
                  ),
                ),
              );
            }}
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={uid} x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="currentColor" stopOpacity=".31" />
                  <stop offset="1" stopColor="currentColor" stopOpacity=".03" />
                </linearGradient>
                <clipPath id={uid + "clip"}>
                  <path d={line + " L100 " + y(0) + " H0 Z"} />
                </clipPath>
              </defs>
              {levels.map((n, i) => (
                <path
                  key={i}
                  d={"M0 " + y(n) + "H100"}
                  stroke="var(--iui-track)"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray={i === levels.length - 1 ? "none" : "3 4"}
                />
              ))}
              <g clipPath={"url(#" + uid + "clip)"}>
                <rect width="100" height="100" fill={"url(#" + uid + ")"} />
                <path
                  d={Array.from(
                    { length: 121 },
                    (_, i) => "M" + i * 1.05 + " 0l-24 100",
                  ).join(" ")}
                  stroke="currentColor"
                  strokeOpacity=".15"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
              <path
                d={line}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.8"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
              />
              <path
                d={"M" + x(cursor) + " " + y(points[cursor]) + " V100"}
                stroke="currentColor"
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
                strokeWidth="1.2"
                opacity=".6"
              />
            </svg>
            <i
              style={{ left: x(cursor) + "%", top: y(points[cursor]) + "%" }}
            />
            {hover != null && (
              <div
                className="iui-tip"
                style={{
                  left: x(cursor) + "%",
                  top: y(points[cursor]) + "%",
                  transform:
                    "translate(" +
                    (x(cursor) > 65 ? "-100%" : x(cursor) < 35 ? "0" : "-50%") +
                    "," +
                    (y(points[cursor]) < 34 ? "14px" : "calc(-100% - 14px)") +
                    ")",
                }}
              >
                {s.axis} {cursor}
                <b>{format(points[cursor], unit)}</b>
              </div>
            )}
            <div className="iui-ticks" aria-hidden="true">
              {ticks.map((i) => (
                <span key={i} style={{ left: x(i) + "%" }}>
                  {i === 0 && <b>{s.axis} </b>}
                  {i}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      <p className="iui-description">{s.description}</p>
    </div>
  );
}
export function IntelligentUI({
  session,
  onChange,
  disabled = false,
  renderControls,
}: Props) {
  const { values, points, total } = evaluate(session);
  const inputs = (
    <div className="iui-controls">
      {session.spec.inputs.map((f) => (
        <Field
          key={f.id}
          f={f}
          value={values[f.id]}
          disabled={disabled}
          onChange={onChange}
        />
      ))}
    </div>
  );
  return (
    <div className="iui">
      <Plot spec={session.spec} points={points} total={total} />
      <div className="iui-side">
        {renderControls ? renderControls(inputs) : inputs}
      </div>
    </div>
  );
}
