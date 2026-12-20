# Intelligent UI Core

[**Try the interactive demo**](https://elreco.github.io/intelligent-ui-core/) · [Explore the spec](#example-spec) · [Connect a model](#generate-a-spec)

[![Test and deploy](https://github.com/elreco/intelligent-ui-core/actions/workflows/pages.yml/badge.svg)](https://github.com/elreco/intelligent-ui-core/actions/workflows/pages.yml)

A TypeScript engine with an optional React 19 interface for interactive, replayable simulations from model-generated JSON. This is an independent open-source project, unaffiliated with OpenAI.

Version 0.1.0 focuses on numeric simulations. Each spec defines slider inputs, an arithmetic program, a time axis and one output. The renderer draws an interactive chart and a keyboard-accessible data table. Replaying a recording requires no model or network access.

## Try it

Use Node.js 24 and npm. From the project root run

```sh
npm ci
npm run dev
```

Open the URL Vite prints. Choose compound interest, API costs or solar energy. Move the sliders, open **Inspect**, then press **Replay**. **Export** downloads the spec and up to 100 input changes. **Import** accepts either a recording or a plain spec. The **JSON** editor changes the starting spec and keeps the last working preview if validation fails. Each preset keeps its own history while the page is open. An import or an applied spec replaces the custom session, so export it first.

`npm run build` emits the SDK in `lib/` and a self-contained browser demo at `dist/index.html`. The demo uses presets or your own files. It makes no requests to model providers.

## Generate a spec

With Ollama running locally, select a model you have installed. For example, on a POSIX shell

```sh
MODEL=qwen3:8b npm run generate -- "Model the energy consumed by a desk lamp over 30 days."
```

Import the resulting `generated.iui.json`. Move the file before running the command again. The CLI refuses to overwrite an existing file. Invalid model output fails validation and creates no file.

The Node CLI uses Chat Completions with JSON object output at `http://127.0.0.1:11434/v1` by default. To use a compatible hosted endpoint set `MODEL_URL` to its HTTPS base URL ending in `/v1`, set `MODEL` and supply `MODEL_API_KEY` through the shell environment. The chosen endpoint receives your prompt and the example schema. Keep credentials outside the web bundle and the repository. Never prefix keys with VITE_.

## Install

Build the archive with `npm ci`, `npm run build` and `npm pack`. Copy the resulting archive into your app directory and run the following command there. This version is not published to the npm registry.

```sh
npm install ./intelligent-ui-core-0.1.0.tgz
```

## Use the engine without React

Import the core module in JavaScript or TypeScript. It uses Zod for validation. Your application supplies the controls, chart and any other UI. For example, with the original Solar energy spec exported from the demo as a JSON string named `json`

```js
import { load, evaluate, change, save } from "intelligent-ui-core/core"

const start = load(json)
const next = change(start, { id: "capacity", value: 4 })
const { total, points } = evaluate(next) // 510 kWh after 30 days
const recording = save(next)
```

## Integrate with React

For the built-in controls, chart and table, use React 19 and import the component and CSS.

```tsx
import { useState } from "react"
import { IntelligentUI, load, change, type Change } from "intelligent-ui-core"
import "intelligent-ui-core/style.css"

export function Simulation({ json }: { json: string }) {
  // Validate untrusted input before mounting, or wrap the component in an error boundary.
  const [session, set] = useState(() => load(json))
  const [error, report] = useState("")
  function update(event: Change, replaceLast: boolean) {
    try {
      const current = replaceLast
        ? { ...session, events: session.events.slice(0, -1) }
        : session
      set(change(current, event))
      report("")
      return true
    } catch (e) {
      report(String(e))
      return false
    }
  }
  return <>
    <IntelligentUI session={session} onChange={update} />
    {error && <p role="alert">{error}</p>}
  </>
}
```

Pass a new React key when switching documents. For a renderer-independent integration import `load`, `evaluate`, `change`, `save` and `jsonSchema` from `intelligent-ui-core/core`. Only pass sessions returned by the parser and update functions to the evaluator and renderer.

## Example spec

```json
{
  "version": 1,
  "title": "Running distance",
  "description": "Constant daily distance with no rest days.",
  "inputs": [
    {"id":"daily","label":"Daily kilometres","min":1,"max":20,"step":1,"value":5,"unit":""}
  ],
  "periods": 7,
  "axis": "Day",
  "steps": [
    {"id":"distance","op":"*","a":"daily","b":"t"}
  ],
  "result": {"ref":"distance","label":"Total kilometres","unit":""}
}
```

The example ends at 35 km. The time index `t` runs from zero through the period count. Each operand is a finite numeric literal, an input ID, `t` or an earlier step ID. Supported operators are addition, subtraction, multiplication, division and exponentiation. The TypeScript schema in [src/core.ts](src/core.ts) defines the supported fields and units. See [site/examples.ts](site/examples.ts) for more examples.

## Boundaries

- Maximum 64 KiB of input JSON, six integer sliders, 24 arithmetic steps, 120 periods and 100 changes. Reset starts a fresh recording.
- Duplicate identifiers, unknown properties, invalid references, unsafe ranges and undefined arithmetic are rejected. Each intermediate replay state is checked.
- The model cannot provide executable code, markup, external actions or arbitrary network destinations through a spec. Imported labels render as text.
- Calculations use JavaScript numbers. The UI rounds display values to two decimals. Check formulas, units and model assumptions yourself. Technical validation does not establish factual accuracy.
- This release handles complete documents. Streaming, automatic repair, free-form layouts, arbitrary widgets and in-browser AI chat are outside v0.1.

## Test and publish

```sh
npx playwright install chromium
npm run ci
```

The suite runs unit tests, strict TypeScript checks, a production build and Chromium checks at 1366, 768, 390 and 320 px. Provider tests use a stub. Set BROWSER_PATH to an installed executable if needed.

[The Pages workflow](.github/workflows/pages.yml) verifies pull requests and publishes successful main builds. Select **Settings → Pages → GitHub Actions** for an existing repository. The project uses relative asset paths.

For a new personal repository, `bash scripts/publish.sh` uses an authenticated GitHub CLI to create a **public** intelligent-ui-core repository, push main and enable Pages. It stops if the repository already exists. The account must have permission to publish workflows and configure Pages. If Pages is enabled after a build already finished, rerun the workflow from Actions.

## Contributing

Send small changes with a reproducible test. Use synthetic data for shared session files. Include expected values for changes to calculations.

Licensed under [Apache 2.0](LICENSE). See [NOTICE](NOTICE) for bundled third-party licenses.
