import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
const source = await readFile("src/lib/meridian/camera.ts", "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ES2022,
  },
});
const { approach, framing, portWidth } = await import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);

test("camera backs out before changing windows and snaps under reduced motion", () => {
  assert.deepEqual(approach(1, 1, 2, 0.1, true), [2, 1]);
  let [deck, z] = approach(1, 1, 2, 0.1, false);
  assert.equal(deck, 1);
  assert.ok(z < 1 && z > 0);
  for (let i = 0; i < 100; i++) [deck, z] = approach(deck, z, 2, 0.05, false);
  assert.deepEqual([deck, z], [2, 1]);
});
test("small windows stay framed across aspect ratios", () => {
  for (const [width, height] of [
    [375, 740],
    [768, 1024],
    [1366, 768],
    [2400, 900],
  ]) {
    const { range } = framing(width, height, false);
    assert.ok((portWidth * 500) / 20.22 < 1.35);
    assert.ok(portWidth / ((range * 0.573 * width) / height) < 0.84);
    assert.ok(0.0305 / (range * 0.573) < 0.54);
  }
});
test("ship contains the three independent open bays and console", async () => {
  const bytes = await readFile("static/models/meridian.glb");
  assert.equal(bytes.toString("ascii", 0, 4), "glTF");
  const json = JSON.parse(
    bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)),
  );
  for (const name of ["Aviary", "Media", "Garden", "Service console"])
    assert.ok(json.nodes.some((n) => n.name === name));
});

const travelSrc = await readFile("src/lib/meridian/voyage.ts", "utf8");
const travelJs = ts.transpileModule(travelSrc, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ES2022,
  },
}).outputText;
const { voyage, crossing, crossingTime, destinations } = await import(
  "data:text/javascript;base64," + Buffer.from(travelJs).toString("base64")
);

test("warp accelerates, travels forwards and arrives at rest", () => {
  let last = 0;
  for (let n = 0; n <= 100; n++) {
    const sample = crossing((n * crossingTime) / 100);
    assert.ok(sample.distance >= last);
    last = sample.distance;
  }
  assert.equal(crossing(0).speed, 0);
  assert.equal(crossing(0).turn, 0);
  // Ship turns into the warp heading before streaks engage and holds aligned through peak speed.
  assert.ok(crossing(crossingTime * 0.1).turn > 0.3);
  assert.equal(crossing(crossingTime * 0.1).speed, 0);
  assert.equal(crossing(crossingTime / 2).turn, 1);
  assert.equal(crossing(crossingTime / 2).speed, 1);
  assert.equal(crossing(crossingTime).turn, 0);
  assert.equal(crossing(crossingTime).speed, 0);
  assert.equal(last, 1);
});

test("paused travel never starts automatically, manual travel wraps to Sol", async () => {
  const notices = [];
  const route = voyage(
    "",
    (n) => notices.push(n),
    () => {},
    () => ({}),
  );
  route.step(500, true, true);
  route.step(500, false, false);
  assert.deepEqual(notices, []);
  for (const name of [...destinations.slice(1), "Sol"]) {
    route.depart();
    assert.equal(route.step(0, true, true).speed, 0);
    assert.equal(notices.at(-1), name);
    if (name !== "Sol")
      assert.ok(
        (await readFile("static/space/" + name.toLowerCase() + ".webp"))
          .length > 0,
      );
  }
  route.destroy();
});
test("flight time counts only exterior time and allows interruption", () => {
  const notices = [];
  const route = voyage(
    "",
    (n) => notices.push(n),
    () => {},
    () => ({}),
  );
  for (let i = 0; i < 116; i++) route.step(1, false, true);
  assert.equal(notices.at(-1), "In transit");
  route.step(0.01, false, false);
  assert.equal(notices.at(-1), destinations[1]);
  route.destroy();
});
