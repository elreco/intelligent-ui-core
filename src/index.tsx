import { useId, useState, useRef } from "react";
import { evaluate, type Session, type Change } from "./core.js";
export * from "./core.js";
export const format = (n: number, u: string) =>
  (u === "$" ? "$" : "") +
  n.toLocaleString("en-US", { maximumFractionDigits: 2 }) +
  (["", "$"].includes(u) ? "" : (u === "%" ? "" : " ") + u);
export function IntelligentUI({
  session,
  onChange,
  disabled = false,
}: {
  session: Session;
  onChange: (event: Change, replaceLast: boolean) => unknown;
  disabled?: boolean;
}) {
  const { spec: s } = session;
  const { points, total, values } = evaluate(session);
  const [hover, setHover] = useState<number>();
  const cursor =
    hover != null && hover < points.length ? hover : points.length - 1;
  const uid = useId();
  const drag = useRef<{ id: string; written: boolean } | null>(null);
  const end = points.length - 1;
  const hi = Math.max(0, ...points) || (Math.min(...points) === 0 ? 1 : 0);
  const lo = Math.min(0, ...points);
  const y = (n: number) => 148 - ((n - lo) / (hi - lo)) * 133;
  const x = (i: number) => (i / end) * 500;
  const line = points
    .map((n, i) => (i ? "L" : "M") + x(i) + " " + y(n))
    .join(" ");
  const ticks = [
    ...new Set(Array.from({ length: 5 }, (_, i) => Math.round((end * i) / 4))),
  ];
  return (
    <div className="iui">
      <div className="iui-controls">
        {s.inputs.map((f) => (
          <label key={f.id}>
            <span>
              {f.label}
              <b>{format(values[f.id], f.unit)}</b>
            </span>
            <input
              type="range"
              min={f.min}
              max={f.max}
              step={f.step}
              value={values[f.id]}
              disabled={disabled}
              aria-label={f.label}
              aria-valuetext={format(values[f.id], f.unit)}
              style={{
                background:
                  "linear-gradient(to right, var(--iui-accent) " +
                  (100 * (values[f.id] - f.min)) / (f.max - f.min) +
                  "%,var(--iui-track) 0)",
              }}
              onPointerDown={(e) => {
                drag.current = { id: f.id, written: false };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
              onKeyDown={() => {
                drag.current = null;
              }}
              onChange={(e) => {
                const active = drag.current;
                const ok = onChange(
                  { id: f.id, value: e.target.valueAsNumber },
                  active?.id === f.id && active.written,
                );
                if (active && ok !== false) active.written = true;
              }}
            />
          </label>
        ))}
      </div>
      <div className="iui-plot">
        <div className="iui-caption">
          {s.result.label} <span>·</span> {s.axis} {cursor}
        </div>
        <output aria-live="polite">
          {format(points[cursor], s.result.unit)}
        </output>
        <div
          className="iui-graph"
          onPointerLeave={() => setHover(undefined)}
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            setHover(
              Math.max(
                0,
                Math.round(((e.clientX - box.left) * end) / box.width),
              ),
            );
          }}
        >
          <svg
            role="img"
            aria-label={
              s.result.label +
              " from " +
              format(points[0], s.result.unit) +
              " to " +
              format(total, s.result.unit)
            }
            viewBox="0 0 500 155"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={uid} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".31" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
              </linearGradient>
            </defs>
            {[15, 59, 103, 148].map((v) => (
              <path
                key={v}
                d={"M0 " + v + "H500"}
                stroke="var(--iui-track)"
                strokeDasharray="4 4"
              />
            ))}
            <path d={line + " L500 148 H0 Z"} fill={"url(#" + uid + ")"} />
            <path
              d={line}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
            <path
              d={"M" + x(cursor) + " " + y(points[cursor]) + " V148"}
              stroke="currentColor"
              strokeDasharray="3 4"
              opacity=".6"
            />
          </svg>
          <i
            style={{
              left: x(cursor) / 5 + "%",
              top: y(points[cursor]) / 1.55 + "%",
            }}
          />
        </div>
        <div className="iui-ticks">
          {ticks.map((i) => (
            <span key={i} style={{ left: x(i) / 5 + "%" }}>
              {i === 0 ? s.axis + " " : ""}
              {i}
            </span>
          ))}
        </div>
        <details>
          <summary>View data</summary>
          <table>
            <thead>
              <tr>
                <th>{s.axis}</th>
                <th>{s.result.label}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((v, i) => (
                <tr key={i}>
                  <td>{i}</td>
                  <td>{format(v, s.result.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </div>
  );
}
