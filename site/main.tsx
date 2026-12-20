/// <reference types="vite/client" />
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Braces,
  ChartSpline,
  Check,
  ChevronDown,
  CodeXml,
  Download,
  FileUp,
  History,
  Layers,
  Monitor,
  Moon,
  Play,
  RotateCcw,
  ScanSearch,
  Square,
  Sun,
  Terminal,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Artwork, Logo } from "./art";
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

const repo = import.meta.env.VITE_REPOSITORY;
const source = repo ? "https://github.com/" + repo : undefined;
const icons = [TrendingUp, Layers, Zap];
const tabs = [
  ["Preview", Monitor],
  ["JSON", Braces],
  ["Inspect", ScanSearch],
] as const;
const stringify = (v: unknown) => JSON.stringify(v, null, 2);
const message = (e: unknown) =>
  e instanceof Error ? e.message : "Could not read the interface.";
const example = (i: number) => load(stringify(examples[i]));
function Playground() {
  const [session, setSession] = useState(() => example(0));
  const [selection, setSelection] = useState(0);
  const [panel, setPanel] = useState<string>("Preview");
  const [draft, setDraft] = useState(() => stringify(session.spec));
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState<number | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const { spec, events } = session;
  const busy = playing !== null;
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
      const next = change(
        replaceLast ? { spec, events: events.slice(0, -1) } : session,
        event,
      );
      setSession(next);
      setError("");
      return true;
    } catch (e) {
      setError(message(e));
      return false;
    }
  }
  function open(next: Session, idx = -1) {
    setPlaying(null);
    setSession(next);
    setSelection(idx);
    setDraft(stringify(next.spec));
    setPanel("Preview");
    setError("");
  }
  function apply(text: string) {
    try {
      open(load(text));
    } catch (e) {
      setError(message(e));
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([save(session)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.download = "session.iui.json";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const shown =
    playing === null ? session : { spec, events: events.slice(0, playing) };
  const numbers = evaluate(shown);
  return (
    <section id="playground">
      <div className="section-title">
        <h2>Playground</h2>
        <span className="local">
          <i />
          Runs locally
        </span>
      </div>
      <div className="workbench">
        <div className="toolbar">
          <div className="select">
            {selection < 0 ? (
              <CodeXml />
            ) : (
              icons.map((Icon, i) =>
                i === selection ? <Icon key={i} /> : null,
              )
            )}
            <strong>{spec.title}</strong>
            <ChevronDown />
            <select
              aria-label="Example"
              value={selection}
              onChange={(e) => {
                const i = Number(e.target.value);
                open(example(i), i);
              }}
            >
              {selection < 0 && (
                <option value="-1" disabled>
                  Custom interface
                </option>
              )}
              {examples.map((s, i) => (
                <option value={i} key={s.title}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
          <div className="tabs">
            {tabs.map(([name, Icon]) => (
              <button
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
              </button>
            ))}
          </div>
        </div>
        {error && (
          <div role="alert">
            {error} The previous valid interface is still available in Preview.
          </div>
        )}
        {panel === "Preview" && (
          <>
            <IntelligentUI
              key={spec.title}
              session={shown}
              onChange={update}
              disabled={busy}
            />
            <p className="description">{spec.description}</p>
          </>
        )}
        {panel === "JSON" && (
          <div className="editor">
            <p>
              Edit the starting values or paste a generated spec. Applying a
              spec starts a new recording.
            </p>
            <textarea
              aria-label="Interface JSON"
              spellCheck={false}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="actions">
              <button className="primary" onClick={() => apply(draft)}>
                Apply JSON
              </button>
              <button
                onClick={() => {
                  setDraft(stringify(spec));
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
            <div>
              <h3>Validation</h3>
              {[
                "Schema v1",
                spec.inputs.length + " bounded inputs",
                spec.steps.length + " arithmetic operations",
                numbers.points.length + " finite data points",
              ].map((t) => (
                <p key={t}>
                  <Check />
                  {t}
                </p>
              ))}
              <small>
                Checks structure and arithmetic. Verify assumptions
                independently.
              </small>
            </div>
            <div>
              <h3>Calculation</h3>
              <pre>
                {spec.steps
                  .map(
                    ({ id, a, op, b }) => id + " = " + a + " " + op + " " + b,
                  )
                  .join("\n")}
              </pre>
              <small>
                t runs from 0 to {numbers.points.length - 1}. Output uses{" "}
                {spec.result.ref}.
              </small>
            </div>
            <div>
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
                <small>Adjust an input in Preview to start recording.</small>
              )}
            </div>
          </div>
        )}
        <div className="bar">
          <div>
            <button
              onClick={() => {
                setPlaying(null);
                setSession({ spec, events: [] });
                setError("");
              }}
              disabled={!events.length && !error}
            >
              <RotateCcw />
              Reset
            </button>
            <button
              disabled={!events.length}
              onClick={() => {
                setError("");
                setPanel("Preview");
                setPlaying(busy ? null : 0);
              }}
            >
              {busy ? <Square /> : <Play />}
              {busy ? "Stop" : "Replay"}
              {events.length > 0 && (
                <span>
                  {busy ? playing + "/" : ""}
                  {events.length}
                </span>
              )}
            </button>
          </div>
          <div>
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
      </div>
      <p className="hint">
        <History />{" "}
        {selection < 0
          ? "Custom JSON loaded locally."
          : "Preset example. No live model or API key."}{" "}
        Move a slider to record changes, then press Replay.
      </p>
    </section>
  );
}
function App() {
  const [night, setNight] = useState(false);
  return (
    <div className={night ? "night app" : "app"} id="top">
      <header>
        <nav className="wrap">
          <a href="#top" className="brand">
            <Logo />
            Intelligent UI Core
          </a>
          <div className="links">
            <a href="#playground">Playground</a>
            <a href="#docs">Docs</a>
            {source && <a href={source}>GitHub</a>}
            <button
              aria-label={night ? "Light mode" : "Dark mode"}
              onClick={() => setNight(!night)}
            >
              {night ? <Sun /> : <Moon />}
            </button>
          </div>
        </nav>
      </header>
      <div className="wrap">
        <section className="hero">
          <div className="intro">
            <div className="eyebrow">
              <span>v0.1.0</span> Open-source React SDK
            </div>
            <h1>
              Turn JSON into
              <br />
              <em>interactive UI.</em>
            </h1>
            <p>
              Render AI responses as interactive components. Validate the data,
              inspect the logic, and replay every change.
            </p>
            <div className="actions">
              <a className="primary" href="#playground">
                <Play /> Try playground
              </a>
              <a href="#docs">
                <BookOpen /> Get started
              </a>
            </div>
          </div>
          <div className="illustration">
            <Artwork />
          </div>
        </section>
        <Playground />
        <section id="docs">
          <div className="section-title">
            <h2>Get started</h2>
          </div>
          <div className="docs">
            <article>
              <ChartSpline />
              <h3>Explore a simulation</h3>
              <p>
                Choose an example from the menu. Move a slider and hover over
                the chart, or open the data table. Export the session to replay
                it later on any device.
              </p>
            </article>
            <article>
              <Braces />
              <h3>Design with JSON</h3>
              <p>
                Open JSON to edit the spec. Each step reads a number, an input,
                a previous step or the time index <code>t</code>. Inspect shows
                the formulas and the recorded events.
              </p>
            </article>
            <article>
              <Terminal />
              <h3>Connect a model</h3>
              <p>
                From the project directory, run the CLI with Node 24 and a local
                Ollama model. Import the generated file here. Model calls stay
                outside this page.
              </p>
            </article>
          </div>
          <details className="guide">
            <summary>
              Generate a spec with Ollama <ChevronDown />
            </summary>
            <p>
              Start Ollama and substitute a model installed on your machine. The
              CLI writes a validated file named generated.iui.json.
            </p>
            <pre>
              npm ci{"\n"}MODEL=qwen3:8b npm run generate -- "Estimate daily
              water usage"
            </pre>
          </details>
          <details className="guide">
            <summary>
              Use the React component <ChevronDown />
            </summary>
            <p>
              Run npm run build in the project, then npm pack. Install the
              resulting archive in your React 19 app. Pass a JSON string as the
              spec prop on first render.
            </p>
            <pre>{`import { useState } from 'react'
import { IntelligentUI, load, change } from 'intelligent-ui-core'
import 'intelligent-ui-core/style.css'

export function Simulation({ spec }) {
  const [session, set] = useState(() => load(spec))
  const [error, report] = useState('')
  function update(event) {
    try { set(change(session, event)); report('') }
    catch (e) { report(e.message) }
  }
  return <>
    <IntelligentUI session={session} onChange={update} />
    {error && <p role="alert">{error}</p>}
  </>
}`}</pre>
          </details>
        </section>
        <footer>
          <span>Intelligent UI Core · Apache 2.0</span>
          <a href="#top">Back to top</a>
        </footer>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
