import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTs } from "./load-ts.mjs";
const { parseSpecies, chooseFlock, ago, savedSpecies, photoUrl } = await loadTs(
  "src/lib/meridian/feeder.ts",
);
const { seasonOf, sunElevation, daylight } = await loadTs(
  "src/lib/meridian/almanac.ts",
);
const { parseRelease, isFresh } = await loadTs("src/lib/meridian/releases.ts");
const { psnr, verdict } = await loadTs("src/lib/meridian/encode.ts");

const row = (scientific_name, count_7d, extra = {}) => ({
  species: scientific_name,
  scientific_name,
  count: 100,
  count_1d: 1,
  count_7d,
  count_30d: count_7d * 3,
  last_seen: "2026-12-21T10:00:00Z",
  ...extra,
});

test("malformed feeder rows are dropped instead of reaching the page", () => {
  const parsed = parseSpecies([
    row("Pica pica", 3),
    null,
    "robin",
    row("Turdus merula", "lots"),
    row("Parus major", 1, { last_seen: "yesterday-ish" }),
    { species: "No counts" },
  ]);
  assert.deepEqual(parsed.map((s) => s.scientific), ["Pica pica"]);
  assert.throws(() => parseSpecies({ detail: "rate limited" }));
});

test("flock follows the week's visits and keeps room for rarer species", () => {
  const species = parseSpecies([
    row("Columba palumbus", 196),
    row("Pica pica", 160),
    row("Erithacus rubecula", 18),
    row("Cyanistes caeruleus", 1),
    row("Sciurus carolinensis", 90),
  ]);
  const known = new Set([
    "Columba palumbus",
    "Pica pica",
    "Erithacus rubecula",
    "Cyanistes caeruleus",
  ]);
  const flock = chooseFlock(species, 8, known);
  const count = (name) => flock.filter((n) => n === name).length;
  assert.equal(flock.length, 8);
  assert.equal(count("Sciurus carolinensis"), 0);
  assert.equal(count("Cyanistes caeruleus"), 1);
  assert.ok(count("Columba palumbus") >= count("Pica pica"));
  assert.ok(count("Pica pica") > count("Erithacus rubecula"));
});

test("a quiet week falls back to the month, and an empty feeder to no birds", () => {
  const quiet = parseSpecies([row("Pica pica", 0, { count_30d: 1 })]);
  assert.deepEqual(chooseFlock(quiet, 3, new Set(["Pica pica"])), ["Pica pica"]);
  assert.deepEqual(chooseFlock([], 8, new Set(["Pica pica"])), []);
});

test("the saved visitors are valid and photo paths cannot be escaped", () => {
  assert.ok(savedSpecies.length >= 5);
  assert.ok(photoUrl("../../api/settings").includes("..%2F..%2Fapi%2Fsettings"));
});

test("visit times read naturally", () => {
  const now = Date.parse("2026-12-22T12:00:00Z");
  assert.equal(ago("2026-12-22T11:59:40Z", now), "just now");
  assert.equal(ago("2026-12-22T11:20:00Z", now), "40 min ago");
  assert.equal(ago("2026-12-22T11:00:00Z", now), "1 hour ago");
  assert.equal(ago("2026-12-21T10:00:00Z", now), "yesterday");
  assert.equal(ago("2026-12-11T12:00:00Z", now), "11 days ago");
});

test("ship daylight tracks the British sun", () => {
  assert.equal(daylight(new Date("2026-12-22T00:00:00Z")), 0);
  assert.equal(daylight(new Date("2026-06-21T12:00:00Z")), 1);
  const noon = sunElevation(new Date("2026-12-22T12:05:00Z"));
  assert.ok(noon > 12 && noon < 15, String(noon));
  assert.ok(sunElevation(new Date("2026-12-22T17:00:00Z")) < 0);
  assert.equal(seasonOf(new Date("2026-12-22T12:00:00Z")), "winter");
  assert.equal(seasonOf(new Date("2026-04-02T12:00:00Z")), "spring");
  assert.equal(seasonOf(new Date("2026-07-02T12:00:00Z")), "summer");
  assert.equal(seasonOf(new Date("2026-10-02T12:00:00Z")), "autumn");
});

test("only recent, well-formed releases bring a supply craft", () => {
  const now = Date.parse("2026-12-22T12:00:00Z");
  const release = parseRelease({
    tag_name: "v2.26.5",
    published_at: "2026-12-11T15:24:46Z",
  });
  assert.equal(release.version, "v2.26.5");
  assert.ok(isFresh(release, now));
  assert.ok(!isFresh(release, now + 40 * 864e5));
  assert.equal(parseRelease({ message: "API rate limit exceeded" }), null);
});

test("encode check rejects a visibly damaged frame", () => {
  const a = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255]);
  const b = new Uint8ClampedArray([90, 20, 30, 255, 40, 50, 60, 255]);
  assert.equal(psnr(a, a), Infinity);
  assert.ok(psnr(a, b) < 20);
  assert.equal(verdict(1000, 400, 40).kept, true);
  assert.equal(verdict(1000, 400, 20).kept, false);
  assert.equal(verdict(1000, 1001, 40).kept, false);
});
