// Exercise a static build, including the real WebGL loader, from a local preview or Pages.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.SITE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const errors = [];
async function openPage(blockModel = false) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().includes("THREE."))
      errors.push(message.text());
  });
  if (blockModel)
    await page.route("**/models/meridian.glb", (route) => route.abort());
  await page.goto(url);
  await page.waitForSelector(
    blockModel ? ".unavailable" : "button.warp:enabled",
  );
  return page;
}
async function command(page, text) {
  const input = page.getByLabel("Terminal command");
  await input.fill(text);
  await input.press("Enter");
}
try {
  const page = await openPage();
  const click = (name) => page.getByRole("button", { name }).first().click();
  // Fixed fleet pose at 1280x720 in reduced motion. Use real hit testing so
  // a decorative overlay intercepting canvas clicks fails this check.
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.mouse.move(930, 350);
  await page.mouse.click(930, 350);
  await page.getByText("Aviary", { exact: true }).waitFor({ timeout: 4000 });
  await click("Fleet");
  for (const region of ["Escarpment", "Umbra", "Veil", "Drift", "Sol"]) {
    await click("Warp");
    await page.getByText(region, { exact: true }).waitFor();
  }
  for (const label of ["Preview nebula", "Preview comet", "Clear sky"])
    await click(label);
  for (const label of ["YA-WAMF", "Optimisarr", "Hortiplanner"]) {
    await click(label);
    assert.match(
      await page.getByRole("link", { name: /Repository/ }).getAttribute("href"),
      /^https:\/\/github.com\/Jellman86\//,
    );
  }
  await click(/Terminal/);
  await page.getByLabel("Terminal command").waitFor();
  await page.locator(".terminal").evaluate(async (button) => {
    button.click();
    await Promise.resolve();
    button.click();
  });
  await page.getByLabel("Terminal command").waitFor({ timeout: 4000 });
  await command(page, "scan");
  await command(page, "jump 8472");
  await click("Return to console");
  await page.getByText(/Signal 8472 logged/).waitFor();
  await command(page, "open");
  await page.getByText(/Usage: open/).waitFor();
  await command(page, "open ya-wamf");
  await page.getByText("Aviary", { exact: true }).waitFor();
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 600],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    const blocked = await page
      .locator("a:visible,button:visible")
      .evaluateAll((elements) =>
        elements
          .filter((el) => {
            const rect = el.getBoundingClientRect();
            const target = document.elementFromPoint(
              rect.x + rect.width / 2,
              rect.y + rect.height / 2,
            );
            return (
              rect.left < 0 ||
              rect.top < 0 ||
              rect.right > innerWidth + 1 ||
              rect.bottom > innerHeight + 1 ||
              !el.contains(target)
            );
          })
          .map((el) => el.textContent),
      );
    assert.deepEqual(
      blocked,
      [],
      "Controls outside or covered at " + width + "x" + height,
    );
  }
  assert.match(await page.locator("h1").first().textContent(), /^Jellman86\b/);
  assert.equal(await page.getByRole("button", { name: /Blueprint/i }).count(), 0);
  await page.close();

  const fallback = await openPage(true);
  await fallback.getByRole("button", { name: "YA-WAMF" }).click();
  await fallback.getByRole("link", { name: /Repository/ }).waitFor();
  await fallback.getByRole("button", { name: /Terminal/ }).click();
  await command(fallback, "jump 8472");
  await fallback.getByText(/Transit requires WebGL/).waitFor();
  assert.deepEqual(errors, []);
  console.log("Meridian browser checks passed for " + url);
} finally {
  await browser.close();
}
