/// <reference types="vite/client" />
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  Braces,
  Check,
  ChevronDown,
  CircleCheck,
  CircleAlert,
  Copy,
  Download,
  FileUp,
  Moon,
  Play,
  RotateCcw,
  ScanSearch,
  SlidersHorizontal,
  Square,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import { Logo, Wave } from "./art";
import { examples } from "./examples";
import {
  IntelligentUI,
  load,
  save,
  change,
  evaluate,
  MAX_BYTES,
  type Session,
  type Change,
} from "../src/index";
import "../src/style.css";
import "./site.css";

const source =
  "https://github.com/" +
  (import.meta.env.VITE_REPOSITORY || "elreco/intelligent-ui-core");
const icons = [TrendingUp, Activity, Sun];
const tabs = [
  ["Controls", SlidersHorizontal],
  ["JSON", Braces],
  ["Inspect", ScanSearch],
] as const;
const stringify = (v: unknown) => JSON.stringify(v, null, 2);
const message = (e: unknown) =>
  e instanceof Error ? e.message : "Could not read the file.";
function workspace(session: Session) {
  return { session, draft: stringify(session.spec) };
}
type Workspace = ReturnType<typeof workspace>;
function Playground() {
  const [items, setItems] = useState<Workspace[]>(() =>
    examples.map((s) => workspace(load(stringify(s)))),
  );
  const [selection, setSelection] = useState(0);
  const [panel, setPanel] = useState("Controls");
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState<number | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const home = useRef<HTMLButtonElement>(null);
  const customButton = useRef<HTMLButtonElement>(null);
  const focusAfterImport = useRef(false);
  useEffect(() => {
    if (!focusAfterImport.current) return;
    focusAfterImport.current = false;
    home.current?.focus({ preventScroll: true });
    const tab = customButton.current;
    if (tab && tab.parentElement) tab.parentElement.scrollLeft = tab.offsetLeft;
  }, [items]);
  const { session, draft } = items[selection];
  const { spec, events } = session;
  const busy = playing !== null;
  const dirty = draft !== stringify(spec);
  function patch(data: Partial<Workspace>) {
    setItems((old) =>
      old.map((w, i) => (i === selection ? { ...w, ...data } : w)),
    );
  }
  useEffect(() => {
    if (playing === null) return;
    const timer = setTimeout(
      () => setPlaying(playing >= events.length ? null : playing + 1),
      Math.min(650, 6500 / events.length),
    );
    return () => clearTimeout(timer);
  }, [playing, events]);
  function update(event: Change, replaceLast = false) {
    try {
      const f = spec.inputs.find((f) => f.id === event.id);
      if (
        f &&
        (!Number.isSafeInteger(event.value) ||
          event.value < f.min ||
          event.value > f.max ||
          (event.value - f.min) % f.step !== 0)
      )
        throw Error(
          f.label +
            " requires a value from " +
            f.min +
            " to " +
            f.max +
            " in steps of " +
            f.step +
            ".",
        );
      patch({
        session: change(
          replaceLast ? { spec, events: events.slice(0, -1) } : session,
          event,
        ),
      });
      setError("");
      return true;
    } catch (e) {
      setError(message(e));
      return false;
    }
  }
  function choose(i: number) {
    setPlaying(null);
    setSelection(i);
    setPanel("Controls");
    setError("");
  }
  function apply(text: string) {
    try {
      const next = workspace(load(text));
      setItems((old) => [...old.slice(0, examples.length), next]);
      if (selection < examples.length) patch({ draft: stringify(spec) });
      focusAfterImport.current = true;
      choose(examples.length);
    } catch (e) {
      setError(message(e));
    }
  }
  function download() {
    try {
      const url = URL.createObjectURL(
        new Blob([save(session)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.download = "session.iui.json";
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      setError(message(e));
    }
  }
  const shown =
    playing === null ? session : { spec, events: events.slice(0, playing) };
  const numbers = evaluate(shown);
  function inspector(inputs: ReactNode) {
    return (
      <>
        <div className="views">
          {tabs.map(([name, Icon], i) => (
            <button
              type="button"
              ref={i === 0 ? home : undefined}
              key={name}
              aria-pressed={name === panel}
              onClick={() => {
                setPanel(name);
                setPlaying(null);
                setError("");
              }}
            >
              <Icon />
              {name}
              {name === "JSON" && dirty && <i aria-label="Draft" />}
            </button>
          ))}
        </div>
        {error && (
          <div role="alert">
            <CircleAlert />
            <div>
              {error} <span>Last valid preview retained.</span>
            </div>
            <button aria-label="Dismiss error" onClick={() => setError("")}>
              <X />
            </button>
          </div>
        )}
        {panel === "Controls" && inputs}
        {panel === "JSON" && (
          <div className="editor">
            <textarea
              aria-label="Interface JSON"
              autoCapitalize="off"
              spellCheck={false}
              value={draft}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  apply(draft);
                }
              }}
              onChange={(e) => {
                patch({ draft: e.target.value });
                setError("");
              }}
            />
            <small>
              {dirty ? "Draft · " : ""}Apply to start a new custom session.
            </small>
            <div className="actions">
              <button className="ts-button" onClick={() => apply(draft)}>
                Apply JSON
              </button>
              <button
                disabled={!dirty}
                onClick={() => {
                  patch({ draft: stringify(spec) });
                  setError("");
                }}
              >
                Discard edits
              </button>
            </div>
          </div>
        )}
        {panel === "Inspect" && (
          <div className="inspect">
            <h3>Validation</h3>
            <div className="check-list">
              {[
                "Schema v1",
                spec.inputs.length + " inputs",
                spec.steps.length + " operations",
                numbers.points.length + " data points",
              ].map((t) => (
                <p key={t}>
                  <Check />
                  {t}
                </p>
              ))}
            </div>
            <h3>Calculation</h3>
            <pre>
              {spec.steps
                .map(({ id, a, op, b }) => id + " = " + a + " " + op + " " + b)
                .join("\n")}
            </pre>
            <small>
              t runs from 0 to {numbers.points.length - 1}. Output uses{" "}
              {spec.result.ref}.
            </small>
            <h3>Recording</h3>
            {events.length ? (
              <ol>
                {events.map((ev, i) => (
                  <li key={i}>
                    {ev.id} → {ev.value}
                  </li>
                ))}
              </ol>
            ) : (
              <small>Adjust an input to record a change.</small>
            )}
          </div>
        )}
      </>
    );
  }
  return (
    <section id="playground" aria-label="Playground">
      <div className="intro">
        <div className="wrap">
          <h1 className="ts-title">Playground</h1>
          <p>Turn JSON into an interactive simulation. Try a slider.</p>
        </div>
        <Wave variant={selection} />
      </div>
      <div className="wrap">
        <div className="toolbar">
          <div className="scenarios" aria-label="Examples">
            {items.map(({ session: { spec: s } }, i) => {
              const Icon = icons[i] ?? Braces;
              return (
                <button
                  key={i}
                  ref={i === examples.length ? customButton : undefined}
                  title={s.title}
                  aria-pressed={selection === i}
                  onClick={() => choose(i)}
                >
                  <Icon />
                  <span>
                    {i === examples.length ? "Custom · " : ""}
                    {s.title}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="files">
            <input
              hidden
              type="file"
              accept=".json,application/json"
              ref={file}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (f.size > MAX_BYTES) {
                  setError("Maximum size is 64 KiB.");
                  return;
                }
                try {
                  apply(await f.text());
                } catch (e) {
                  setError(message(e));
                }
              }}
            />
            <button onClick={() => file.current?.click()}>
              <FileUp />
              Import
            </button>
            <button onClick={download}>
              <Download />
              Export
            </button>
          </div>
        </div>
        <div className="workbench">
          <IntelligentUI
            key={selection}
            session={shown}
            onChange={update}
            disabled={busy}
            renderControls={inspector}
          />
          <div className="footbar">
            <div className="status">
              <CircleCheck />{" "}
              <span>{error || dirty ? "Preview valid" : "Schema valid"}</span>
              <span className="meta">{numbers.points.length} data points</span>
              <span className="meta">
                {events.length} {events.length === 1 ? "change" : "changes"}
              </span>
            </div>
            <div className="actions">
              <button
                onClick={() => {
                  setPlaying(null);
                  patch({ session: { spec, events: [] } });
                  setError("");
                }}
                disabled={!events.length && !error}
              >
                <RotateCcw />
                Reset
              </button>
              <button
                className="ts-button"
                disabled={!events.length}
                title={
                  events.length
                    ? "Play recorded changes"
                    : "Move a slider to record changes"
                }
                onClick={() => {
                  setError("");
                  setPanel("Controls");
                  setPlaying(busy ? null : 0);
                }}
              >
                {busy ? <Square /> : <Play />}
                {busy ? "Stop" : "Replay"}
                {busy && (
                  <span>
                    {playing}/{events.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
        <div className="hint">
          <p>
            {selection === examples.length
              ? "Custom simulation."
              : "Local example. No model calls."}{" "}
            {events.length
              ? "Export to save your recording."
              : "Move a slider to enable replay."}
          </p>
          <a href="#docs">Read the docs</a>
        </div>
      </div>
    </section>
  );
}
const cli = `npm ci
MODEL=qwen3:8b npm run generate -- "Estimate daily water usage"`;
const reactExample = `import { useState } from 'react'
import { IntelligentUI, load, change } from 'intelligent-ui-core'
import 'intelligent-ui-core/style.css'

export function Simulation({ spec }) {
  const [session, set] = useState(() => load(spec))
  const [error, report] = useState('')
  function update(event, replaceLast) {
    try {
      const current = replaceLast
        ? { ...session, events: session.events.slice(0, -1) }
        : session
      set(change(current, event))
      report('')
      return true
    } catch (e) {
      report(e.message)
      return false
    }
  }
  return <>
    <IntelligentUI session={session} onChange={update} />
    {error && <p role="alert">{error}</p>}
  </>
}`;
function Code({ value }: { value: string }) {
  const [status, set] = useState("Copy");
  return (
    <div className="code">
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            set("Copied");
          } catch {
            set("Select text to copy");
          }
          setTimeout(() => set("Copy"), 1900);
        }}
      >
        {status === "Copied" ? <Check /> : <Copy />}
        {status}
      </button>
      <pre>{value}</pre>
    </div>
  );
}
function Docs() {
  return (
    <section className="wrap docs" id="docs">
      <h2>Get started</h2>
      <div className="lessons">
        <details className="guide">
          <summary>
            How does it work? <ChevronDown />
          </summary>
          <p>
            Choose Solar energy. Its JSON describes the inputs, the formula and
            the chart labels. The engine checks the instructions and calculates
            one value per day. React displays the sliders and the chart.
          </p>
          <p>
            Change panel capacity from 8 to 4 kW. The engine recalculates the
            total from 1,020 to 510 kWh in your browser. Open Inspect to see the
            formula and the change you just made.
          </p>
          <p>
            The three examples are built in. You can write your own JSON or use
            a model to generate it with the local command below. Moving a slider
            never calls a model.
          </p>
        </details>
        <details className="guide">
          <summary>
            Try a simulation <ChevronDown />
          </summary>
          <p>
            Pick an example, then drag a slider or type a value and press Enter.
            Move over the chart or use the arrow keys to explore individual
            points. Switch to Table to see every value.
          </p>
          <p>
            Replay restores the original inputs and plays your changes in order.
            Each example keeps its own history while this page is open. Export
            saves up to 100 changes. Import restores them on another device.
          </p>
        </details>
        <details className="guide">
          <summary>
            Write a JSON spec <ChevronDown />
          </summary>
          <p>
            In JSON, paste the example below and press Apply JSON. Each new spec
            replaces the custom session. Export first to keep its history.
            Invalid edits leave the last valid result on screen.
          </p>
          <Code
            value={stringify({
              version: 1,
              title: "Running distance",
              description: "Five kilometres per day, with no rest days.",
              inputs: [
                {
                  id: "daily",
                  label: "Daily kilometres",
                  min: 1,
                  max: 20,
                  step: 1,
                  value: 5,
                  unit: "",
                },
              ],
              periods: 7,
              axis: "Day",
              steps: [{ id: "distance", op: "*", a: "daily", b: "t" }],
              result: { ref: "distance", label: "Total kilometres", unit: "" },
            })}
          />
          <p>
            Each step can read a number, an input, an earlier step or the time
            index <code>t</code>. Inspect shows the formulas and recorded
            changes. Validation checks structure and arithmetic. Check
            assumptions and units independently.
          </p>
        </details>
        <details className="guide">
          <summary>
            Generate a spec with Ollama <ChevronDown />
          </summary>
          <p>
            Clone <a href={source}>the repository</a> and use Node 24. With
            Ollama running, substitute an installed model below. Import the
            generated file from the project directory.
          </p>
          <Code value={cli} />
          <p>
            The local CLI writes <code>generated.iui.json</code>. Move it before
            generating another example. Keep provider credentials outside the
            browser.
          </p>
        </details>
        <details className="guide">
          <summary>
            Install the package <ChevronDown />
          </summary>
          <p>
            Version 0.1.0 is available from source. In a clone of{" "}
            <a href={source}>the repository</a> with Node 24, build the local
            package.
          </p>
          <Code value={"npm ci\nnpm run build\nnpm pack"} />
          <p>Copy the archive to your app directory and install it there.</p>
          <Code value="npm install ./intelligent-ui-core-0.1.0.tgz" />
        </details>
        <details className="guide">
          <summary>
            Use the engine without React <ChevronDown />
          </summary>
          <p>
            Import the core module to calculate results and record changes in
            JavaScript or TypeScript. Supply your own controls and chart. This
            example uses the initial Solar energy JSON as a string.
          </p>
          <Code
            value={`import { load, change, evaluate, save } from 'intelligent-ui-core/core'

const solar = load(json)
const updated = change(solar, { id: 'capacity', value: 4 })
const { total, points } = evaluate(updated) // 510 kWh, 31 points
const recording = save(updated)`}
          />
        </details>
        <details className="guide">
          <summary>
            Use the React component <ChevronDown />
          </summary>
          <p>
            For ready-made controls, a chart and a table, install the package in
            a React 19 app. Pass a validated JSON string as the spec prop on
            first render.
          </p>
          <Code value={reactExample} />
        </details>
      </div>
    </section>
  );
}
function App() {
  const [night, setNight] = useState(() => {
    try {
      return localStorage.getItem("iui-theme") === "dark";
    } catch {
      return false;
    }
  });
  const [docs, setDocs] = useState(location.hash === "#docs");
  useEffect(() => {
    const sync = () => setDocs(location.hash === "#docs");
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return (
    <div className={night ? "night app" : "app"} id="top">
      <header>
        <nav className="wrap">
          <a href="#top" className="brand">
            <Logo dark={night} />
            Intelligent UI Core
          </a>
          <div className="links">
            <a href="#playground" aria-current={!docs ? "page" : undefined}>
              Playground
            </a>
            <a href="#docs" aria-current={docs ? "page" : undefined}>
              Docs
            </a>
          </div>
          <div className="extra">
            <button
              aria-label={night ? "Light mode" : "Dark mode"}
              onClick={() => {
                setNight(!night);
                try {
                  localStorage.setItem("iui-theme", night ? "light" : "dark");
                } catch {}
              }}
            >
              {night ? <Sun /> : <Moon />}
            </button>
            <a href={source} aria-label="GitHub">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                width="19"
                height="19"
                aria-hidden="true"
              >
                <path d="M12 .5a11.8 11.8 0 0 0-3.73 23c.6.1.82-.25.82-.57v-2.2c-3.34.72-4.04-1.42-4.04-1.42-.54-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.21.09 1.85 1.24 1.85 1.24 1.07 1.83 2.8 1.3 3.48.99.11-.78.42-1.31.76-1.61-2.66-.3-5.46-1.33-5.46-5.92 0-1.31.47-2.38 1.24-3.22-.12-.31-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.6 11.6 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.18a4.63 4.63 0 0 1 1.24 3.22c0 4.6-2.8 5.61-5.48 5.91.43.37.82 1.1.82 2.22v3.28c0 .32.22.68.83.57A11.8 11.8 0 0 0 12 .5Z" />
              </svg>
              <span>GitHub</span>
            </a>
          </div>
        </nav>
      </header>
      <Playground />
      <Docs />
      <footer className="wrap">
        <span>Intelligent UI Core · v0.1.0</span>
        <a href={source + "/blob/main/LICENSE"}>Apache 2.0</a>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
