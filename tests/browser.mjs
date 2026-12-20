import { chromium, firefox, webkit } from "playwright";
import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { load, evaluate } from "../src/core.ts";
const engine = process.env.BROWSER || "chromium";
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath: process.env.BROWSER_PATH || undefined,
});
try {
  for (const width of [1366, 768, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 1024 },
      reducedMotion: "reduce",
    });
    const issues = [];
    page.on("pageerror", (err) => issues.push(err.message));
    page.on("request", (req) => {
      if (/^https?:/.test(req.url())) issues.push(req.url());
    });
    page.setDefaultTimeout(5000);
    await page.goto(new URL("../dist/index.html", import.meta.url).href);
    await page
      .getByText("Projected balance", { exact: false })
      .first()
      .waitFor();
    const button = (name) => page.getByRole("button", { name });
    const slider = (name) => page.getByRole("slider", { name });
    const total = () => page.locator("output").innerText();
    await page.evaluate(() => document.fonts.ready);
    if (process.env.SHOTS)
      await page.screenshot({ path: "../view" + width + ".png" });
    assert.equal(await total(), "$46,609.57");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const plot = slider("Projected balance by year");
    await plot.press("Home");
    assert.equal(await plot.getAttribute("aria-valuetext"), "Year 0, $10,000");
    await plot.press("ArrowRight");
    assert.equal(await page.locator(".iui-tip b").innerText(), "$10,800");
    await button("Table").click();
    assert.equal(await page.locator("tbody tr").count(), 21);
    await button("Chart").click();
    const input = page.getByRole("textbox", { name: "Annual return value" });
    await input.focus();
    await input.fill("25");
    await input.press("Enter");
    await page.getByRole("alert").waitFor();
    assert.equal(await total(), "$46,609.57");
    await input.focus();
    await input.fill("0");
    await input.press("Enter");
    assert.equal(await total(), "$10,000");
    await button("API costs").click();
    await button("Compound interest").click();
    assert.equal(await total(), "$10,000");
    await button("Reset").click();
    const box = await slider("Annual return").boundingBox();
    const mid = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.53, mid);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.95, mid, { steps: 10 });
    await page.mouse.up();
    assert.notEqual(await total(), "$46,609.57");
    await button("Inspect").click();
    assert.equal(await page.locator(".inspect li").count(), 1);
    await button("Reset").click();
    await button("Controls").click();
    await slider("Annual return").press("Home");
    assert.equal(await total(), "$10,000");
    await slider("Initial investment").press("End");
    assert.equal(await total(), "$50,000");
    await button("Inspect").click();
    assert.equal(await page.locator(".inspect li").count(), 2);
    await button("Replay").click();
    await button("Stop").waitFor({ state: "visible" });
    await button("Stop").waitFor({ state: "hidden" });
    assert.equal(await total(), "$50,000");
    const downloaded = page.waitForEvent("download");
    await button("Export").click();
    const file = await (await downloaded).path();
    assert.equal(evaluate(load(await readFile(file, "utf8"))).total, 50000);
    await button("Reset").click();
    assert.equal(await total(), "$46,609.57");
    await button("API costs").click();
    assert.equal(await total(), "$540");
    await button("Solar energy").click();
    assert.equal(await total(), "1,020 kWh");
    await button("JSON").click();
    const editor = page.getByLabel("Interface JSON");
    const raw = JSON.parse(await editor.inputValue());
    await editor.fill("{");
    await button("Apply JSON").click();
    await page.getByRole("alert").waitFor();
    await button("Controls").click();
    assert.equal(await total(), "1,020 kWh");
    await button("JSON").click();
    assert.equal(await editor.inputValue(), "{");
    raw.inputs[0].value = 4;
    await editor.fill(JSON.stringify(raw));
    await button("Apply JSON").click();
    assert.equal(await total(), "510 kWh");
    await page.locator("input[type=file]").setInputFiles(file);
    await page.waitForFunction(
      () => document.querySelector("output")?.textContent === "$50,000",
    );
    assert.equal(await total(), "$50,000");
    await button("Dark mode").click();
    await button("Light mode").waitFor();
    if (process.env.SHOTS)
      await page.screenshot({
        path: "../night" + width + ".png",
        fullPage: true,
      });
    for (const entry of await page.locator(".guide summary").all())
      await entry.click();
    await page.getByText("Use the engine without React").waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(issues, []);
    console.log(engine, width, "px: all browser checks passed");
    await page.close();
  }
} finally {
  await browser.close();
}
