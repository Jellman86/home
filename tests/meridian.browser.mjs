// Exercise a static build, including the real WebGL loader, from a local preview or Pages.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.SITE_URL || "http://127.0.0.1:4173/ship/";
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const errors = [];
const recently = new Date(Date.now() - 2 * 36e5).toISOString();
const sighting = (common_name, scientific_name, count_7d) => ({
  common_name, scientific_name, count_1d: 1, count_7d, count_30d: count_7d * 2, last_seen: recently,
});
const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
// Outside services are stubbed, so the suite never depends on a garden.
async function stub(page, feederUp) {
  const headers = { "access-control-allow-origin": "*" };
  await page.route("https://api.github.com/**", (route) =>
    route.fulfill({ headers, json: { tag_name: "v9.8.7", published_at: recently } }));
  await page.route("https://yetanotherwhosatmyfeeder.pownet.uk/**", (route) => {
    if (!feederUp) return route.abort();
    const { pathname } = new URL(route.request().url());
    if (pathname === "/api/species")
      return route.fulfill({ headers, json: [sighting("Eurasian Wren", "Troglodytes troglodytes", 41), sighting("European Robin", "Erithacus rubecula", 12)] });
    if (pathname === "/api/events")
      return route.fulfill({ headers, json: [{ has_snapshot: true, frigate_event: "test-1", detection_time: recently }] });
    return route.fulfill({ headers, contentType: "image/png", body: pixel });
  });
}
async function openPage(blockModel = false, feederUp = true) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await stub(page, feederUp);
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
  const status = (text) => page.getByRole("status").getByText(text, { exact: true }).waitFor({ timeout: 6000 });
  await status("Aviary");
  await click("Leave");
  await click("Closer");
  await click("Wider");
  // The sights button names what it will bring, then moves on to the next.
  for (const [name, label] of [["Nebula", "Nebula"], ["Comet", "Comet"], ["Convoy", "Passing convoy"], ["Asteroids", "Debris field"]]) {
    await click(name);
    await status("Sol · " + label);
  }
  // Worlds outside answer when selected.
  await page.mouse.click(700, 200);
  await status("Saturn, seen from the far side. Few get this view.");
  for (const region of ["Escarpment", "Umbra", "Veil", "Drift", "Sol"]) {
    await click("Warp");
    await status(region);
  }
  for (const label of ["YA-WAMF", "Optimisarr", "Hortiplanner"]) {
    await click(label);
    assert.match(
      await page.getByRole("link", { name: /Repository/ }).getAttribute("href"),
      /^https:\/\/github.com\/Jellman86\//,
    );
    await page.getByText(/v9\.8\.7 released 2 hours ago/).waitFor();
  }

  // The aviary lists whoever the feeder reports, and shows their photo.
  await click("YA-WAMF");
  await page.getByText(/Live from my garden/).waitFor();
  await click(/Eurasian Wren/);
  await page.getByRole("img", { name: "Eurasian Wren at the feeder" }).waitFor();
  await page.locator(".tag").getByText("Eurasian Wren").waitFor({ state: "attached" });

  // The media lab really encodes: low quality must fail its own check.
  await click("Optimisarr");
  await page.getByText("Passed", { exact: true }).waitFor();
  await page.getByLabel(/Quality/).fill("5");
  await page.getByText("Original kept", { exact: true }).waitFor();

  await click("Hortiplanner");
  await page.locator(".rows button").first().click();
  await page.locator(".record").getByText(/Bench/).waitFor();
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
  await command(page, "season summer");
  await page.getByText("Deck 3 replanted for summer.").waitFor();
  await command(page, "time 25");
  await page.getByText(/Usage: time/).waitFor();
  await command(page, "time 23");
  await page.getByText("Ship time set to 23:00.").waitFor();
  await command(page, "open the pod bay doors");
  await click(/^Terminal$/);
  await page.getByText(/afraid I can't do that/).waitFor();
  await command(page, "flare");
  await click(/^Terminal$/);
  await command(page, "events");
  await page.getByText(/Seen on this route/).waitFor();
  await command(page, "voyager");
  await status("Sol · Old probe");
  await click(/^Terminal$/);
  await command(page, "open");
  await page.getByText(/Usage: open/).waitFor();
  await command(page, "open hortiplanner");
  await page.getByText("On the bench in summer").waitFor();
  await click("YA-WAMF");
  await status("Aviary");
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
          // Lists scroll inside the panel, so only fixed controls must fit.
          .filter((el) => !el.closest(".details"))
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

  const offline = await openPage(false, false);
  await offline.getByRole("button", { name: "YA-WAMF" }).click();
  await offline.getByText(/The feeder is not answering/).waitFor();
  await offline.getByRole("button", { name: /European Robin/ }).click();
  await offline.getByText(/visits in 30 days/).waitFor();
  await offline.close();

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
