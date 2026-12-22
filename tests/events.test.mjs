import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTs } from "./load-ts.mjs";
const { catalogue, kinds, chooseEvent, nextGap, firstGap, findEvent, showing } = await loadTs(
  "src/lib/meridian/events.ts",
);
/** Repeatable randomness, so a failure can be replayed. */
function dice(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

test("the first event comes soon enough for a short visit", () => {
  for (const r of [0, 0.5, 0.999]) assert.ok(firstGap(() => r) >= 8 && firstGap(() => r) <= 20);
  for (const r of [0, 0.5, 0.999]) assert.ok(nextGap(() => r) >= 20 && nextGap(() => r) <= 60);
});

test("recent events are never repeated", () => {
  const random = dice(11);
  for (let region = 0; region < 5; region++) {
    let recent = [];
    for (let n = 0; n < 400; n++) {
      const kind = chooseEvent(region, recent, random);
      assert.ok(!recent.slice(-3).includes(kind), kind + " repeated in region " + region);
      assert.ok(catalogue[kind].regions[region] > 0, kind + " does not belong in region " + region);
      recent.push(kind);
    }
  }
});

test("every event can happen somewhere, and the improbable one stays rare", () => {
  const random = dice(5),
    seen = new Map();
  for (let region = 0; region < 5; region++)
    for (let n = 0, recent = []; n < 3000; n++) {
      const kind = chooseEvent(region, recent, random);
      recent = [...recent, kind].slice(-3);
      seen.set(kind, (seen.get(kind) ?? 0) + 1);
    }
  assert.deepEqual([...seen.keys()].sort(), [...kinds].sort());
  assert.ok(seen.get("improbable") / 15000 < 0.04);
});

test("the terminal understands an event by name", () => {
  assert.equal(findEvent("comet"), "comet");
  assert.equal(findEvent("Voyager"), "probe");
  assert.equal(findEvent("asteroids"), "rocks");
  assert.equal(findEvent("teapot"), null);
  assert.equal(findEvent(""), null);
});

test("the button never gives away the improbable one", () => {
  const offered = showing.map((s) => s.kind);
  assert.equal(new Set(offered).size, offered.length);
  assert.ok(offered.every((k) => kinds.includes(k)));
  assert.ok(!offered.includes("improbable"));
});
