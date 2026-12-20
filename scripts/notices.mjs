import { readFile, appendFile } from "node:fs/promises";
const notices = await readFile("NOTICE", "utf8");
await appendFile(
  "dist/index.html",
  "\n<!--\n" + notices.replaceAll("--", "- -") + "\n-->\n",
);
