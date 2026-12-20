import { z } from "zod";

export const MAX_BYTES = 65536;
const id = z.string().regex(/^[a-z][a-z0-9_]{0,23}$/);
const label = z.string().trim().min(1).max(64);
const integer = z.int().min(-1e9).max(1e9);
const operand = z.union([id, z.number().min(-1e9).max(1e9)]);
const action = z.strictObject({ id, value: integer });
const schema = z.strictObject({
  version: z.literal(1),
  title: label,
  description: z.string().trim().min(1).max(240),
  inputs: z
    .array(
      z.strictObject({
        id,
        label,
        min: integer,
        max: integer,
        step: z.int().positive().max(1e9),
        value: integer,
        unit: z.enum(["$", "%", "years", "days", "kW", "hours", ""]),
      }),
    )
    .min(1)
    .max(6),
  axis: z.enum(["Year", "Month", "Day", "Hour"]),
  periods: z.union([id, z.int().min(1).max(120)]),
  steps: z
    .array(
      z.strictObject({
        id,
        op: z.enum(["+", "-", "*", "/", "^"]),
        a: operand,
        b: operand,
      }),
    )
    .min(1)
    .max(24),
  result: z.strictObject({
    ref: id,
    label,
    unit: z.enum(["$", "%", "kWh", "kg", ""]),
  }),
});
const recording = z.strictObject({
  spec: schema,
  events: z.array(action).max(100),
});
export type Spec = z.infer<typeof schema>;
export type Change = z.infer<typeof action>;
export type Session = z.infer<typeof recording>;
export const jsonSchema = () => z.toJSONSchema(schema);
function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error(reason);
}
function inRange(field: Spec["inputs"][number], n: number) {
  check(
    Number.isSafeInteger(n) &&
      n >= field.min &&
      n <= field.max &&
      (n - field.min) % field.step === 0,
    "Invalid value for " + field.id,
  );
}
function validate(s: Spec) {
  const ids = new Set(["t"]);
  function register(key: string) {
    check(
      !ids.has(key) && key !== "constructor" && key !== "prototype",
      "Reserved or repeated ID: " + key,
    );
    ids.add(key);
  }
  for (const field of s.inputs) {
    register(field.id);
    check(
      field.min < field.max && (field.max - field.min) % field.step === 0,
      "Invalid range for " + field.id,
    );
    inRange(field, field.value);
  }
  if (typeof s.periods === "string") {
    const field = s.inputs.find((f) => f.id === s.periods);
    check(
      field && field.min >= 1 && field.max <= 120,
      "Periods must refer to an input between 1 and 120",
    );
  }
  for (const step of s.steps) {
    for (const arg of [step.a, step.b])
      check(
        typeof arg === "number" || ids.has(arg),
        "Unknown or forward reference: " + arg,
      );
    register(step.id);
  }
  check(
    s.steps.some((step) => step.id === s.result.ref),
    "Unknown result: " + s.result.ref,
  );
}
function calculate(op: Spec["steps"][number]["op"], a: number, b: number) {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      check(b !== 0, "Division by zero");
      return a / b;
    case "^":
      check(Math.abs(b) <= 120, "Exponent outside safe range");
      return a ** b;
  }
}
// Only sessions returned by load() and change() should enter this interpreter.
export function evaluate({ spec: s, events }: Session) {
  const vars = new Map(s.inputs.map((f) => [f.id, f.value]));
  for (const event of events) vars.set(event.id, event.value);
  const values = Object.fromEntries(vars);
  const read = (key: number | string) =>
    typeof key === "number" ? key : vars.get(key)!;
  const periods = read(s.periods);
  check(
    Number.isInteger(periods) && periods >= 1 && periods <= 120,
    "Invalid period count",
  );
  const points: number[] = [];
  for (let t = 0; t <= periods; t++) {
    vars.set("t", t);
    for (const { id, op, a, b } of s.steps) {
      const value = calculate(op, read(a), read(b));
      check(
        Number.isFinite(value) && Math.abs(value) <= 1e14,
        "Invalid or oversized result at " + id,
      );
      vars.set(id, value);
    }
    points.push(read(s.result.ref));
  }
  return { values, points, total: points.at(-1)! };
}
export function change(session: Session, raw: unknown): Session {
  const event = action.parse(raw);
  const field = session.spec.inputs.find((f) => f.id === event.id);
  check(field, "Unknown input: " + event.id);
  inRange(field, event.value);
  check(
    session.events.length < 100,
    "Recording full. Reset to begin another run.",
  );
  const next = { spec: session.spec, events: [...session.events, event] };
  evaluate(next);
  return next;
}
export function load(text: string): Session {
  check(
    typeof text === "string" &&
      text.length <= MAX_BYTES &&
      new TextEncoder().encode(text).length <= MAX_BYTES,
    "Maximum size is 64 KiB",
  );
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON. Check quotes, commas and brackets.");
  }
  const parsed = recording.safeParse(
    raw && typeof raw === "object" && Object.hasOwn(raw, "spec")
      ? raw
      : { spec: raw, events: [] },
  );
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(issue.path.join(".") + " — " + issue.message.slice(0, 160));
  }
  const { spec, events } = parsed.data;
  validate(spec);
  const start = { spec, events: [] };
  evaluate(start);
  return events.reduce<Session>(change, start);
}
export function save(session: Session) {
  const json = JSON.stringify(session);
  check(
    new TextEncoder().encode(json).length <= MAX_BYTES,
    "Recording is too large",
  );
  return json;
}
