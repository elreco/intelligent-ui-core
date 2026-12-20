import test from "node:test";
import assert from "node:assert/strict";
import { load, save, change, evaluate, MAX_BYTES } from "../src/core.ts";
import { examples } from "../site/examples.ts";
import { generate } from "../scripts/provider.mjs";

const read = (x) => load(JSON.stringify(x));
const sample = () => structuredClone(examples[0]);
test("annual compounding produces the reference series", () => {
  const { points, total } = evaluate(read(sample()));
  assert.equal(points.length, 21);
  assert.equal(points[0], 10000);
  assert.equal(points[1], 10800);
  assert.equal(total.toFixed(2), "46609.57");
});
test("API cost example uses per-million pricing", () =>
  assert.equal(evaluate(read(examples[1])).total, 540));
test("solar example accounts for losses", () =>
  assert.equal(evaluate(read(examples[2])).total, 1020));
test("events are immutable and can be replayed after export", () => {
  const start = read(sample()),
    next = change(start, { id: "rate", value: 0 });
  assert.equal(start.events.length, 0);
  assert.equal(evaluate(next).total, 10000);
  assert.deepEqual(load(save(next)), next);
});
test("rejects malformed or oversized streams", () => {
  for (const bad of [
    "{",
    "null",
    '"',
    " ".repeat(MAX_BYTES + 1),
    "é".repeat(40000),
  ])
    assert.throws(() => load(bad));
});
for (const [name, mutate] of Object.entries({
  "unknown fields": (s) => (s.script = "alert(1)"),
  "unknown operation": (s) => (s.steps[0].op = "eval"),
  "unknown result": (s) => (s.result.ref = "missing"),
  "prototype key": (s) => (s.inputs[0].id = "constructor"),
  "reserved index": (s) => (s.inputs[0].id = "t"),
  "zero denominator": (s) => (s.steps[0].b = 0),
  "unsafe exponent": (s) => (s.steps[2].b = 121),
  "unbounded growth": (s) => (s.steps[2].a = 10000),
  "empty inputs": (s) => (s.inputs = []),
  "oversized graph": (s) => (s.periods = 121),
  "zero step": (s) => (s.inputs[0].step = 0),
  "out of bounds": (s) => (s.inputs[0].value = 50001),
  "misaligned value": (s) => (s.inputs[0].value = 1234),
  "invalid period input": (s) => (s.periods = "initial"),
  "duplicate id": (s) => (s.steps[2].id = "rate"),
  "forward reference": (s) => (s.steps[0].a = "balance"),
  "circular reference": (s) => (s.steps[1].a = "factor"),
  "oversized label": (s) => (s.title = "x".repeat(65)),
  "expression string": (s) => (s.steps[0].a = "1+alert(1)"),
  "too many steps": (s) => (s.steps = Array(25).fill(s.steps[0])),
})) {
  test("rejects " + name, () => {
    const s = sample();
    mutate(s);
    assert.throws(() => read(s));
  });
}
test("checks every intermediate event even if the final value is valid", () => {
  const spec = sample();
  spec.steps[0].b = "rate";
  assert.throws(
    () =>
      read({
        spec,
        events: [
          { id: "rate", value: 0 },
          { id: "rate", value: 4 },
        ],
      }),
    /Division by zero/,
  );
});
test("rejects events against unknown fields or invalid ranges", () => {
  for (const e of [
    { id: "x", value: 4 },
    { id: "rate", value: 50 },
    { id: "initial", value: 2001 },
  ])
    assert.throws(() => change(read(sample()), e));
});
test("recording cannot exceed 100 changes", () => {
  const spec = sample(),
    events = Array(100).fill({ id: "rate", value: 3 });
  const full = read({ spec, events });
  assert.throws(() => change(full, events[0]), /Recording full/);
  assert.throws(() => read({ spec, events: [...events, events[0]] }));
});
test("check 300 reproducible changes against independent formulas", () => {
  for (const [idx, s] of examples.entries()) {
    let state = read(s);
    for (let i = 0; i < 100; i++) {
      const field = s.inputs[i % 3];
      state = change(state, {
        id: field.id,
        value:
          field.min +
          ((17 * i + 5) % ((field.max - field.min) / field.step + 1)) *
            field.step,
      });
      const { values: v, total } = evaluate(state);
      const expected = [
        () => v.initial * (1 + v.rate / 100) ** v.years,
        () => (v.requests * v.tokens * 30 * v.price) / 1e6,
        () => v.capacity * v.sun * (1 - v.loss / 100) * 30,
      ][idx]();
      assert.ok(Math.abs(total - expected) < 1e-6);
    }
    assert.deepEqual(load(save(state)), state);
  }
});
test("model adapter validates OpenAI-compatible responses and uses the selected host", async () => {
  const spec = await generate(
    "growth",
    { MODEL: "local" },
    async (url, options) => {
      assert.equal(url.href, "http://127.0.0.1:11434/v1/chat/completions");
      assert.equal(JSON.parse(options.body).model, "local");
      return Response.json({
        choices: [{ message: { content: JSON.stringify(sample()) } }],
      });
    },
  );
  assert.deepEqual(spec, sample());
});
test("model failures do not produce a spec", async () => {
  await assert.rejects(
    generate(
      "growth",
      { MODEL: "local" },
      async () => new Response("", { status: 429 }),
    ),
    /429/,
  );
  await assert.rejects(
    generate("growth", { MODEL: "local" }, async () =>
      Response.json({ choices: [{ message: { content: "{}" } }] }),
    ),
  );
  await assert.rejects(
    generate("growth", { MODEL: "x", MODEL_URL: "http://example.org" }),
    /HTTPS/,
  );
});
