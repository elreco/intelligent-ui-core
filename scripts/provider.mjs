import { load, jsonSchema } from "../src/core.ts";
import { examples } from "../site/examples.ts";

export async function generate(prompt, env = process.env, request = fetch) {
  if (!prompt?.trim() || prompt.length > 2000)
    throw new Error("Provide a simulation request of 1–2000 characters.");
  const endpoint = new URL(
    (env.MODEL_URL || "http://127.0.0.1:11434/v1").replace(/\/$/, "") +
      "/chat/completions",
  );
  if (
    endpoint.protocol !== "https:" &&
    !(
      endpoint.protocol === "http:" &&
      ["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname)
    )
  )
    throw new Error("Use HTTPS for remote models.");
  if (!env.MODEL)
    throw new Error("Set MODEL to your installed or hosted model name.");
  const headers = { "Content-Type": "application/json" };
  if (env.MODEL_API_KEY) headers.Authorization = "Bearer " + env.MODEL_API_KEY;
  const instructions = [
    "Create one interactive numerical simulation. Respond only with a JSON object following this schema.",
    JSON.stringify(jsonSchema()),
    "Use unique lowercase IDs. t is a reserved time index from zero to periods. Each operand is a number, t, an input ID or a preceding step ID. Avoid division by zero. Use integers for sliders. Align defaults and maxima to step. Use 1 to 120 periods. State assumptions in description. Never invent real data.",
    "Example:",
    JSON.stringify(examples[0]),
  ].join("\n");
  const res = await request(endpoint, {
    method: "POST",
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(120000),
    body: JSON.stringify({
      model: env.MODEL,
      stream: false,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error("Model returned HTTP " + res.status);
  const text = (await res.json()).choices?.[0]?.message?.content;
  if (typeof text !== "string") throw new Error("No JSON response from model.");
  return load(text).spec;
}
