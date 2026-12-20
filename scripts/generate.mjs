import { writeFile } from "node:fs/promises";
import { generate } from "./provider.mjs";
try {
  const spec = await generate(process.argv.slice(2).join(" "));
  await writeFile("generated.iui.json", JSON.stringify(spec, null, 2), {
    flag: "wx",
  });
  console.log("Import generated.iui.json into the playground.");
} catch (e) {
  console.error(
    e.code === "EEXIST"
      ? "Move generated.iui.json before generating another spec."
      : e.message,
  );
  process.exitCode = 1;
}
