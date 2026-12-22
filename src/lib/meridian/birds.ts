// Life-size British garden birds, in metres, facing +X with the head at +Y.
// Each body is one lofted skin; plumage is painted from field marks onto it.
import * as THREE from "three";
import { bake, clamp, merged, mix, noiseField, smooth, tint } from "./kit";

type RGB = [number, number, number];
type Paint = (u: number, v: number, n: number) => RGB;
type Shape = "songbird" | "tit" | "crow" | "pigeon";
type Plumage = {
  shape: Shape;
  /** Body length without the tail. */
  size: number;
  tail: number;
  pitch: number;
  body: Paint;
  /** s runs shoulder to wingtip, t from upper edge (0) to lower edge (1). */
  wing: Paint;
  tailColour: [string, string];
  beak: { length: number; depth: number; colour: string };
  eye: string;
  legs: string;
};

const hex = (value: string): RGB => {
  const n = parseInt(value.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const blend = (a: RGB, b: RGB, t: number): RGB => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];
const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Soft-edged region between two values. */
const within = (x: number, a: number, b: number, soft = 0.025) =>
  smooth(a - soft, a + soft, x) * (1 - smooth(b - soft, b + soft, x));
const spot = (u: number, v: number, cu: number, cv: number, ru: number, rv: number) =>
  1 - smooth(0.75, 1.15, Math.hypot((u - cu) / ru, (v - cv) / rv));

/** Layer named colours: each entry covers what came before by its weight. */
function layers(base: string, ...over: [string, number][]): RGB {
  let c = hex(base);
  for (const [colour, weight] of over) c = blend(c, hex(colour), clamp(weight));
  return c;
}
/** Wing with coverts, optional bars and pale-edged flight feathers. */
function wing(
  coverts: string,
  quills: string,
  edge: string,
  extra: (s: number, t: number) => [string, number][] = () => [],
): Paint {
  return (s, t, n) => {
    const flight = smooth(0.4, 0.5, s + t * 0.12);
    const row = (t * 9 + s * 2.2) % 1;
    const line = smooth(0.78, 0.96, row) * flight;
    const scallop =
      smooth(0.72, 0.95, (s * 13 + Math.abs(((t * 5) % 1) - 0.5) * 0.9) % 1) *
      (1 - flight);
    return shade(
      layers(
        coverts,
        [quills, flight],
        [edge, line * 0.75 + scallop * 0.35],
        ...extra(s, t),
      ),
      0.88 + n * 0.24,
    );
  };
}
const streaks = (u: number, v: number, n: number) =>
  smooth(0.45, 0.8, Math.sin(v * 58 + n * 4) * 0.5 + 0.5) *
  smooth(0.3, 0.6, Math.sin(u * 46 + Math.floor(v * 18) * 2.3) * 0.5 + 0.5);

const crowBody =
  (nape: number): Paint =>
  (u, v, n) =>
    shade(
      layers(
        "#17191d",
        ["#23304a", 0.35 * within(v, 0.1, 0.5, 0.2)],
        ["#8b909a", nape * within(u, 0.7, 0.865, 0.03) * within(v, 0.13, 0.66, 0.1)],
      ),
      0.8 + n * 0.4,
    );

export const plumages: Record<string, Plumage> = {
  "Erithacus rubecula": {
    shape: "songbird", size: 0.112, tail: 0.055, pitch: 0.5,
    body: (u, v, n) => {
      const face = smooth(0.9, 0.93, u) * smooth(0.18, 0.26, v);
      const bib = within(u, 0.52, 0.93, 0.03) * smooth(0.42, 0.47, v + (u - 0.7) * 0.42);
      const bibRim = within(u, 0.48, 0.92, 0.04) * smooth(0.33, 0.4, v + (u - 0.7) * 0.42);
      return shade(
        layers(
          "#75664a",
          ["#ded5c2", smooth(0.62, 0.72, v)],
          ["#b79e78", within(v, 0.56, 0.68, 0.05) * (1 - smooth(0.5, 0.6, u))],
          ["#8c979c", bibRim],
          ["#dc622a", Math.max(face, bib)],
        ),
        0.86 + n * 0.28,
      );
    },
    wing: wing("#75664a", "#5b4e3a", "#8f7d5c"),
    tailColour: ["#665840", "#5a4c37"],
    beak: { length: 0.13, depth: 0.05, colour: "#2b2622" },
    eye: "#120d0a", legs: "#6d4a37",
  },
  "Prunella modularis": {
    shape: "songbird", size: 0.118, tail: 0.058, pitch: 0.24,
    body: (u, v, n) => {
      const back = 1 - smooth(0.4, 0.52, v);
      const ear = spot(u, v, 0.87, 0.36, 0.06, 0.11);
      const crown = smooth(0.8, 0.86, u) * (1 - smooth(0.1, 0.18, v));
      return shade(
        layers(
          "#707985",
          ["#c9c4ba", smooth(0.7, 0.85, v) * (1 - smooth(0.45, 0.6, u))],
          ["#7c5638", back * (1 - smooth(0.74, 0.82, u))],
          ["#2f2219", back * streaks(u, v, n) * (1 - smooth(0.74, 0.8, u)) * 0.9],
          ["#7a5a42", within(v, 0.5, 0.72, 0.05) * streaks(u, v, n) * (1 - smooth(0.5, 0.62, u))],
          ["#6e5744", Math.max(ear * 0.85, crown * 0.8)],
        ),
        0.86 + n * 0.28,
      );
    },
    wing: wing("#6e4a30", "#4b3525", "#a5744a", (s, t) => [
      ["#c9a983", within(s, 0.4, 0.425, 0.01) * smooth(0.2, 0.4, t) * 0.7],
    ]),
    tailColour: ["#54402f", "#47362a"],
    beak: { length: 0.13, depth: 0.045, colour: "#2d2725" },
    eye: "#4a2114", legs: "#9b5d47",
  },
  "Columba palumbus": {
    shape: "pigeon", size: 0.31, tail: 0.145, pitch: 0.3,
    body: (u, v, n) => {
      const patch = spot(u, v, 0.735, 0.36, 0.045, 0.15);
      const sheen = within(u, 0.68, 0.8, 0.02) * within(v, 0.06, 0.62, 0.08);
      return shade(
        layers(
          "#7f8c9d",
          ["#b48c93", smooth(0.44, 0.62, v) * within(u, 0.36, 0.76, 0.08)],
          ["#b9bec6", smooth(0.62, 0.8, v) * (1 - smooth(0.28, 0.42, u))],
          ["#5e8a72", sheen * 0.75],
          ["#95687f", sheen * smooth(0.5, 0.9, n) * 0.6],
          ["#f2f2ee", patch],
        ),
        0.92 + n * 0.16,
      );
    },
    wing: wing("#808a98", "#3e444e", "#aab0b8", (s, t) => [
      ["#f5f5f1", within(t, 0.84, 1.1, 0.03) * within(s, 0.12, 0.55, 0.04)],
    ]),
    tailColour: ["#79838f", "#33373e"],
    beak: { length: 0.085, depth: 0.045, colour: "#df8b45" },
    eye: "#d8cf8a", legs: "#b5505a",
  },
  "Pica pica": {
    shape: "crow", size: 0.235, tail: 0.25, pitch: 0.3,
    body: (u, v, n) =>
      shade(
        layers(
          "#0f1115",
          ["#1d2f4b", 0.4 * within(v, 0.1, 0.5, 0.2)],
          ["#f4f3ee", within(u, 0.17, 0.545, 0.018) * smooth(0.5, 0.54, v)],
          ["#f4f3ee", spot(u, v, 0.62, 0.27, 0.1, 0.14)],
        ),
        0.9 + n * 0.2,
      ),
    wing: wing("#12161d", "#1d3f74", "#2f69a8", (s, t) => [
      ["#f4f3ee", within(t, -1, 0.3, 0.05) * (1 - smooth(0.2, 0.3, s))],
      ["#1e6a5c", within(s, 0.42, 0.7, 0.08) * within(t, 0.25, 0.7, 0.1) * 0.55],
    ]),
    tailColour: ["#1f5a4e", "#1c2f58"],
    beak: { length: 0.155, depth: 0.075, colour: "#111216" },
    eye: "#170f0b", legs: "#15161a",
  },
  "Coloeus monedula": {
    shape: "crow", size: 0.225, tail: 0.115, pitch: 0.32,
    body: crowBody(1),
    wing: wing("#1b1e24", "#15171c", "#2f3a4e"),
    tailColour: ["#191b20", "#14161a"],
    beak: { length: 0.115, depth: 0.07, colour: "#17181b" },
    eye: "#d9dde0", legs: "#17181b",
  },
  "Corvus corone": {
    shape: "crow", size: 0.31, tail: 0.17, pitch: 0.3,
    body: crowBody(0),
    wing: wing("#16181d", "#111317", "#28303f"),
    tailColour: ["#15171b", "#111215"],
    beak: { length: 0.18, depth: 0.095, colour: "#131417" },
    eye: "#150f0c", legs: "#131417",
  },
  "Turdus merula": {
    shape: "songbird", size: 0.172, tail: 0.1, pitch: 0.3,
    body: (_u, _v, n) => shade(hex("#17171a"), 0.75 + n * 0.5),
    wing: wing("#1a1a1d", "#141416", "#2c2a2a"),
    tailColour: ["#161618", "#111113"],
    beak: { length: 0.155, depth: 0.06, colour: "#f0951f" },
    eye: "#0e0b09", legs: "#4a3527",
  },
  "Cyanistes caeruleus": {
    shape: "tit", size: 0.088, tail: 0.046, pitch: 0.42,
    body: (u, v, n) => {
      const head = smooth(0.765, 0.79, u);
      const stripe = within(v, 0.305, 0.385, 0.02) * smooth(0.78, 0.8, u);
      const collar = within(u, 0.75, 0.79, 0.012) * smooth(0.2, 0.26, v);
      const bib = smooth(0.86, 0.9, v) * within(u, 0.77, 0.985, 0.02);
      return shade(
        layers(
          "#7f9157",
          ["#efd04a", smooth(0.44, 0.52, v)],
          ["#3f4a55", smooth(0.95, 0.98, v) * within(u, 0.35, 0.62, 0.05) * 0.6],
          ["#f3f3ec", head],
          ["#3b78bd", head * (1 - smooth(0.17, 0.21, v)) * smooth(0.82, 0.86, u)],
          ["#223a5c", Math.max(stripe, collar, bib)],
        ),
        0.92 + n * 0.16,
      );
    },
    wing: wing("#4479b4", "#3b5f8c", "#7ba7cf", (s, t) => [
      ["#f5f5ee", within(s, 0.38, 0.43, 0.012) * smooth(0.1, 0.25, t)],
    ]),
    tailColour: ["#4a82bd", "#3a6697"],
    beak: { length: 0.09, depth: 0.065, colour: "#2c3036" },
    eye: "#0e0c0c", legs: "#5a6a80",
  },
  "Parus major": {
    shape: "tit", size: 0.104, tail: 0.058, pitch: 0.4,
    body: (u, v, n) => {
      const head = smooth(0.77, 0.79, u);
      return shade(
        layers(
          "#7b8c4e",
          ["#ecce46", smooth(0.44, 0.52, v)],
          ["#14161a", smooth(0.91, 0.94, v)],
          ["#14161a", head],
          ["#f6f5ef", spot(u, v, 0.86, 0.55, 0.066, 0.17)],
        ),
        0.92 + n * 0.16,
      );
    },
    wing: wing("#71889c", "#4d5f70", "#a3b5c0", (s, t) => [
      ["#f1f2ea", within(s, 0.38, 0.42, 0.012) * smooth(0.1, 0.25, t)],
    ]),
    tailColour: ["#5b7084", "#46586a"],
    beak: { length: 0.11, depth: 0.065, colour: "#1b1c1f" },
    eye: "#0e0c0c", legs: "#5e6d7d",
  },
  "Passer domesticus": {
    shape: "songbird", size: 0.118, tail: 0.055, pitch: 0.36,
    body: (u, v, n) => {
      const back = 1 - smooth(0.4, 0.5, v);
      const body = 1 - smooth(0.74, 0.8, u);
      return shade(
        layers(
          "#b4afa5",
          ["#8a5b38", back * body],
          ["#2b1f18", back * body * streaks(u, v, n)],
          ["#84502f", within(u, 0.74, 0.93, 0.03) * within(v, 0.13, 0.36, 0.04)],
          ["#72757a", smooth(0.8, 0.84, u) * (1 - smooth(0.12, 0.16, v))],
          ["#181513", smooth(0.68, 0.76, v) * smooth(0.68, 0.76, u)],
        ),
        0.88 + n * 0.24,
      );
    },
    wing: wing("#895a36", "#4b3626", "#b98c5c", (s, t) => [
      ["#efe7d7", within(s, 0.3, 0.34, 0.012) * smooth(0.1, 0.3, t)],
    ]),
    tailColour: ["#5a4434", "#4b392d"],
    beak: { length: 0.115, depth: 0.095, colour: "#25211f" },
    eye: "#130e0b", legs: "#a06f55",
  },
  "Troglodytes troglodytes": {
    shape: "songbird", size: 0.074, tail: 0.028, pitch: 0.2,
    body: (u, v, n) =>
      shade(
        layers(
          "#7b4e30",
          ["#c5a37e", smooth(0.5, 0.75, v)],
          ["#e0c8a4", within(v, 0.2, 0.27, 0.02) * smooth(0.82, 0.86, u)],
          ["#3f2719", smooth(0.4, 0.8, Math.sin(u * 105) * 0.5 + 0.5) * 0.55 * (1 - smooth(0.6, 0.75, u))],
        ),
        0.86 + n * 0.28,
      ),
    wing: wing("#754a2d", "#523521", "#b08558"),
    tailColour: ["#744a2e", "#4a2f1e"],
    beak: { length: 0.17, depth: 0.045, colour: "#3d2c22" },
    eye: "#120d0a", legs: "#8c6248",
  },
  "Streptopelia decaocto": {
    shape: "pigeon", size: 0.225, tail: 0.13, pitch: 0.3,
    body: (u, v, n) =>
      shade(
        layers(
          "#b9a797",
          ["#cbb9b1", smooth(0.45, 0.65, v)],
          ["#1d1c1f", within(u, 0.735, 0.765, 0.008) * (1 - smooth(0.4, 0.46, v))],
        ),
        0.93 + n * 0.14,
      ),
    wing: wing("#b3a08e", "#6d655f", "#d0c1b2"),
    tailColour: ["#a99a8d", "#e4ddd5"],
    beak: { length: 0.1, depth: 0.045, colour: "#26262a" },
    eye: "#7c1c17", legs: "#a34a50",
  },
  "Columba oenas": {
    shape: "pigeon", size: 0.25, tail: 0.11, pitch: 0.3,
    body: (u, v, n) =>
      shade(
        layers(
          "#76869a",
          ["#9c8090", smooth(0.5, 0.7, v) * within(u, 0.45, 0.72, 0.06)],
          ["#3f8a6d", within(u, 0.69, 0.78, 0.02) * within(v, 0.1, 0.6, 0.08)],
        ),
        0.92 + n * 0.16,
      ),
    wing: wing("#7d8b9b", "#3c434d", "#9ba6b3"),
    tailColour: ["#74818f", "#2f343b"],
    beak: { length: 0.09, depth: 0.045, colour: "#d9a35c" },
    eye: "#17110e", legs: "#b34a50",
  },
};
export const modelled: ReadonlySet<string> = new Set(Object.keys(plumages));

/** Side profile stations from tail root to face: x, y, half-height, half-width. */
const profiles: Record<Shape, number[][]> = {
  songbird: [
    [0, 0.02, 0.03, 0.04], [0.08, 0.01, 0.075, 0.08], [0.2, -0.015, 0.15, 0.14],
    [0.36, -0.03, 0.225, 0.2], [0.52, -0.01, 0.25, 0.22], [0.66, 0.06, 0.215, 0.195],
    [0.77, 0.15, 0.175, 0.165], [0.87, 0.215, 0.155, 0.148], [0.95, 0.23, 0.115, 0.105],
    [1, 0.222, 0.055, 0.05],
  ],
  tit: [
    [0, 0.03, 0.03, 0.04], [0.08, 0.015, 0.09, 0.09], [0.2, -0.01, 0.18, 0.165],
    [0.36, -0.02, 0.25, 0.23], [0.52, 0.0, 0.265, 0.245], [0.66, 0.075, 0.235, 0.22],
    [0.76, 0.16, 0.205, 0.2], [0.86, 0.225, 0.185, 0.18], [0.94, 0.24, 0.135, 0.13],
    [0.985, 0.23, 0.06, 0.06],
  ],
  crow: [
    [0, 0.02, 0.035, 0.045], [0.08, 0.01, 0.08, 0.085], [0.2, -0.01, 0.14, 0.135],
    [0.36, -0.02, 0.19, 0.175], [0.52, 0, 0.21, 0.19], [0.66, 0.065, 0.18, 0.165],
    [0.77, 0.145, 0.14, 0.13], [0.87, 0.205, 0.125, 0.112], [0.95, 0.215, 0.095, 0.085],
    [1, 0.205, 0.05, 0.045],
  ],
  pigeon: [
    [0, 0.02, 0.035, 0.05], [0.08, 0.01, 0.08, 0.09], [0.2, -0.01, 0.145, 0.15],
    [0.36, -0.03, 0.21, 0.2], [0.52, -0.025, 0.235, 0.215], [0.66, 0.05, 0.18, 0.17],
    [0.76, 0.17, 0.11, 0.105], [0.85, 0.262, 0.095, 0.085], [0.92, 0.285, 0.078, 0.068],
    [0.97, 0.275, 0.04, 0.036],
  ],
};
const neck: Record<Shape, [number, number]> = {
  songbird: [0.72, 0.1], tit: [0.7, 0.1], crow: [0.72, 0.1], pigeon: [0.66, 0.06],
};
const eyeAt: Record<Shape, [number, number, number]> = {
  // u, angle from the crown, radius
  songbird: [0.885, 1.12, 0.032], tit: [0.88, 1.1, 0.033],
  crow: [0.885, 1.1, 0.02], pigeon: [0.875, 1.2, 0.017],
};

function skin(shape: Shape) {
  const stations = profiles[shape],
    n = stations.length - 1;
  const lane = (k: number) =>
    new THREE.CatmullRomCurve3(
      stations.map((s) => new THREE.Vector3(s[k], 0, 0)),
      false,
      "catmullrom",
      0.5,
    );
  const lanes = [0, 1, 2, 3].map(lane);
  const station = (u: number) => lanes.map((l) => l.getPoint(clamp(u)).x);
  // Map body fraction to station index so u means the same place on every bird.
  const toParam = (u: number) => {
    for (let i = 0; i < n; i++) {
      const a = stations[i][0] / stations[n][0],
        b = stations[i + 1][0] / stations[n][0];
      if (u <= b) return (i + (u - a) / (b - a)) / n;
    }
    return 1;
  };
  return (u: number, angle: number, lift = 1) => {
    const p = toParam(clamp(u));
    const [x, y, h, w] = station(p),
      [xa, ya] = station(p - 0.01),
      [xb, yb] = station(p + 0.01);
    const length = Math.hypot(xb - xa, yb - ya) || 1;
    const nx = -(yb - ya) / length,
      ny = (xb - xa) / length;
    const up = h * Math.cos(angle) * lift,
      side = w * Math.sin(angle) * lift;
    return new THREE.Vector3(x + nx * up + Math.min(0, u) * 1, y + ny * up, side);
  };
}

/** Loft a grid of points into a smooth surface. */
function loft(
  rows: number,
  columns: number,
  at: (a: number, b: number) => THREE.Vector3,
  uvAt: (a: number, b: number) => [number, number],
  weight: (a: number, b: number) => number = () => 0,
) {
  const pos: number[] = [],
    uv: number[] = [],
    head: number[] = [],
    index: number[] = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= columns; j++) {
      const a = i / rows,
        b = j / columns;
      pos.push(...at(a, b).toArray());
      uv.push(...uvAt(a, b));
      head.push(weight(a, b));
      if (i < rows && j < columns) {
        const k = i * (columns + 1) + j;
        index.push(k, k + columns + 1, k + 1, k + 1, k + columns + 1, k + columns + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("headWeight", new THREE.Float32BufferAttribute(head, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function weighted(g: THREE.BufferGeometry, weight: number) {
  const n = g.attributes.position.count;
  g.setAttribute(
    "headWeight",
    new THREE.Float32BufferAttribute(new Float32Array(n).fill(weight), 1),
  );
  return g;
}

let barbs: THREE.Texture | undefined;
function featherRelief() {
  // Overlapping scallops with fine barbs, shared by every bird.
  return (barbs ??= bake(
    256,
    256,
    (u, v) => {
      const row = v * 20,
        shift = Math.floor(row) % 2 ? 0.5 : 0;
      const a = ((u * 30 + shift) % 1) - 0.5,
        b = row % 1;
      const edge = smooth(1.05, 0.72, b + a * a * 2.2);
      return 60 + 150 * edge * (0.45 + 0.55 * b) + 18 * Math.sin((a + b * 0.4) * 60);
    },
    false,
  ));
}

type Model = {
  body: THREE.BufferGeometry;
  hard: THREE.BufferGeometry;
  legs: THREE.BufferGeometry;
  folded: THREE.BufferGeometry;
  open: THREE.BufferGeometry;
  tail: THREE.BufferGeometry;
  bodyMap: THREE.Texture;
  wingMap: THREE.Texture;
};
const models = new Map<string, Model>();

function build(name: string): Model {
  const cached = models.get(name);
  if (cached) return cached;
  const bird = plumages[name],
    surface = skin(bird.shape),
    [neckX] = neck[bird.shape];
  const body = loft(
    54,
    40,
    (a, b) => surface(a, (b - 0.5) * 2 * Math.PI),
    (a, b) => [a, Math.abs(b - 0.5) * 2],
    (a) => smooth(neckX - 0.1, neckX + 0.07, a),
  );

  // Folded wings hug the flank, then taper past the tail root as primaries.
  const wingLength = bird.shape === "crow" ? 0.8 : 0.72;
  const folded = merged(
    [-1, 1].map((side) =>
      loft(
        26,
        12,
        (s, t) => {
          const u = 0.68 - s * wingLength;
          const half = 0.62 * Math.pow(Math.sin(Math.PI * clamp(0.13 + s * 0.87)), 0.72);
          const angle = 1.24 - s * 0.34 + (t - 0.5) * 2 * half;
          const swell = 1.02 + 0.085 * Math.sin(Math.PI * t) * smooth(0, 0.12, s);
          const p = surface(Math.max(0.03, u), angle, swell);
          if (u < 0.03) p.x += u - 0.03;
          if (u < 0.2) p.z += (0.2 - u) * 0.07;
          p.z *= side;
          return p;
        },
        (s, t) => [s, side > 0 ? t : t],
      ),
    ).map((g, i) => {
      if (i === 0) {
        // Mirroring flips the winding, so turn the left wing the right way out.
        const index = g.index!;
        for (let k = 0; k < index.count; k += 3) {
          const a = index.getX(k);
          index.setX(k, index.getX(k + 1));
          index.setX(k + 1, a);
        }
        g.computeVertexNormals();
      }
      return g;
    }),
  );
  // An open wing in the XZ plane, root at the origin, reaching along +Z.
  const reach = bird.shape === "crow" || bird.shape === "pigeon" ? 0.98 : 0.86;
  const open = loft(
    22,
    8,
    (a, b) => {
      const lead = 0.1 * Math.sin(a * Math.PI) - 0.12 * a * a;
      const chord = 0.36 * (1 - a ** 3.2) * (0.92 + 0.08 * Math.cos(a * 22 * Math.PI)) + 0.03;
      return new THREE.Vector3(lead - b * chord, 0.045 * Math.sin(b * Math.PI) * (1 - a), a * reach);
    },
    (a, b) => [0.12 + b * 0.8, a],
  );

  const feathers: THREE.BufferGeometry[] = [],
    tailLength = bird.tail / bird.size;
  for (let i = -4; i <= 4; i++) {
    const graded = bird.shape === "crow" && tailLength > 0.8;
    const length = tailLength * (graded ? 1 - Math.abs(i) * 0.075 : 1 - Math.abs(i) * 0.012);
    const g = loft(
      8,
      2,
      (a, b) =>
        new THREE.Vector3(
          0.05 - a * (length + 0.05),
          0.022 - Math.abs(i) * 0.004 - (b - 0.5) ** 2 * 0.02,
          (b - 0.5) * 0.052 * (1 - Math.max(0, a - 0.86) * 4) + i * (0.012 + a * 0.009),
        ),
      (a, b) => [a, b],
    );
    const c = new Float32Array(g.attributes.position.count * 3),
      from = new THREE.Color(bird.tailColour[0]),
      to = new THREE.Color(bird.tailColour[1]);
    for (let k = 0; k < c.length / 3; k++)
      from.clone().lerp(to, smooth(0.45, 0.85, g.attributes.uv.getX(k))).toArray(c, k * 3);
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    feathers.push(g);
  }

  const hard: THREE.BufferGeometry[] = [];
  const face = surface(1, 0, 0),
    { length, depth, colour } = bird.beak;
  for (const jaw of [1, -1]) {
    const g = loft(
      12,
      10,
      (a, b) => {
        const taper = Math.pow(1 - a, 0.72),
          angle = b * Math.PI;
        return new THREE.Vector3(
          face.x - 0.035 + a * (length + 0.035) * (jaw > 0 ? 1 : 0.93),
          face.y - 0.12 * length * a * a - 0.002 + jaw * Math.sin(angle) * depth * (jaw > 0 ? 0.62 : 0.42) * taper,
          Math.cos(angle) * depth * 0.5 * taper * jaw,
        );
      },
      (a, b) => [a, b],
      () => 1,
    );
    hard.push(tint(g, colour));
  }
  const [eu, angle, radius] = eyeAt[bird.shape];
  for (const side of [-1, 1]) {
    const at = surface(eu, side * angle, 0.965);
    const ball = (r: number, out: number, c: string) => {
      const g = new THREE.SphereGeometry(r, 14, 10);
      g.translate(at.x, at.y, at.z + side * out);
      hard.push(tint(weighted(g, 1), c));
    };
    const pale = !/^#[01]/.test(bird.eye);
    if (name === "Turdus merula") ball(radius * 1.16, -radius * 0.42, "#e8921f");
    ball(radius, 0, bird.eye);
    if (pale) ball(radius * 0.62, radius * 0.5, "#0a0909");
  }

  // Legs belong to the outer group so they stay upright under a tilted body.
  const legs: THREE.BufferGeometry[] = [];
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const g = new THREE.CylinderGeometry(r * 0.8, r, a.distanceTo(b), 7);
    g.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        THREE.Object3D.DEFAULT_UP,
        b.clone().sub(a).normalize(),
      ),
    );
    const m = a.clone().add(b).multiplyScalar(0.5);
    legs.push(g.translate(m.x, m.y, m.z));
  };
  for (const side of [-1, 1]) {
    const foot = new THREE.Vector3(0.02, 0, side * 0.075);
    const ankle = new THREE.Vector3(-0.035, 0.17, side * 0.08);
    rod(foot, ankle, 0.013);
    rod(ankle, new THREE.Vector3(0.03, 0.34, side * 0.09), 0.02);
    for (const turn of [-0.45, 0, 0.45, Math.PI])
      rod(
        foot,
        foot.clone().add(
          new THREE.Vector3(Math.cos(turn) * 0.1, -0.012, Math.sin(turn) * 0.1),
        ),
        0.0095,
      );
  }

  const noise = noiseField(name.length * 91 + 7);
  const paintWith = (paint: Paint, w: number, h: number) =>
    bake(w, h, (u, v) => {
      const n = noise(u * 34, v * 60) * 0.6 + noise(u * 80, v * 26) * 0.4;
      return paint(u, v, n);
    });
  const model: Model = {
    body,
    hard: merged(hard),
    legs: merged(legs),
    folded,
    open,
    tail: merged(feathers),
    // Canvas rows run top-down while UVs run bottom-up; paint in UV space.
    bodyMap: paintWith((u, v, n) => bird.body(u, v, n), 384, 192),
    wingMap: paintWith((s, t, n) => bird.wing(s, t, n), 256, 128),
  };
  for (const map of [model.bodyMap, model.wingMap]) map.flipY = false;
  models.set(name, model);
  return model;
}

export type Bird = ReturnType<typeof createBird>;
export function createBird(name: string, seed: number) {
  const plumage = plumages[name],
    model = build(name),
    [px, py] = neck[plumage.shape];
  const uniforms = {
    headTurn: { value: new THREE.Matrix3() },
    neckAt: { value: new THREE.Vector3(px, py, 0) },
  };
  const turning = <T extends THREE.Material>(material: T): T => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        "attribute float headWeight;uniform mat3 headTurn;uniform vec3 neckAt;\n" +
        shader.vertexShader
          .replace(
            "#include <beginnormal_vertex>",
            "vec3 objectNormal = normalize(mix(normal, headTurn * normal, headWeight));",
          )
          .replace(
            "#include <begin_vertex>",
            "vec3 transformed = mix(position, neckAt + headTurn * (position - neckAt), headWeight);",
          );
    };
    // Same shader for every bird; only the uniforms differ.
    material.customProgramCacheKey = () => "bird-head";
    return material;
  };
  const relief = featherRelief();
  const glossy = plumage.shape === "crow";
  const feather = (map: THREE.Texture) =>
    new THREE.MeshPhysicalMaterial({
      map,
      bumpMap: relief,
      bumpScale: 0.28,
      roughness: glossy ? 0.46 : 0.72,
      sheen: 0.35,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(glossy ? 0x4a6aa0 : 0xfff0dc),
      side: THREE.DoubleSide,
    });

  const root = new THREE.Group(),
    torso = new THREE.Group();
  root.scale.setScalar(plumage.size);
  root.add(torso);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  mesh(model.body, turning(feather(model.bodyMap)), torso);
  mesh(
    model.hard,
    turning(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 })),
    torso,
  );
  const wingSkin = feather(model.wingMap);
  const folded = mesh(model.folded, wingSkin, torso);
  const tail = mesh(
    model.tail,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: glossy ? 0.38 : 0.7,
      side: THREE.DoubleSide,
    }),
    torso,
  );
  const legs = mesh(
    model.legs,
    new THREE.MeshStandardMaterial({ color: plumage.legs, roughness: 0.6 }),
    root,
  );
  const wings = [1, -1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(0.6, 0.1, side * 0.13);
    pivot.scale.z = side;
    mesh(model.open, wingSkin, pivot);
    torso.add(pivot);
    return pivot;
  });
  legs.scale.y = 0.8;
  // The body's lowest point sits this far above the feet.
  const stand = 0.27;
  const matrix = new THREE.Matrix4(),
    euler = new THREE.Euler(0, 0, 0, "YZX");

  return {
    root,
    name,
    size: plumage.size,
    seed,
    /** `flight` 0 is perched and 1 is airborne; angles are in radians. */
    pose(p: {
      flight: number;
      flap: number;
      yaw: number;
      nod: number;
      lean: number;
      breath: number;
      tail: number;
    }) {
      const pitch = plumage.pitch * (1 - p.flight) + 0.08 * p.flight + p.lean;
      torso.rotation.z = pitch;
      // Rotate about the hips, which stay over the feet.
      const hx = 0.38,
        hy = -0.17;
      torso.position.set(
        -(hx * Math.cos(pitch) - hy * Math.sin(pitch)) + 0.02,
        stand - (hx * Math.sin(pitch) + hy * Math.cos(pitch)) - 0.03,
        0,
      );
      torso.scale.set(1, 1 + p.breath * 0.012, 1 + p.breath * 0.018);
      euler.set(0, p.yaw, p.nod - pitch * 0.72);
      uniforms.headTurn.value.setFromMatrix4(matrix.makeRotationFromEuler(euler));
      tail.rotation.z = p.tail;
      const spread = smooth(0.12, 0.5, p.flight);
      folded.visible = spread < 0.5;
      legs.visible = p.flight < 0.75;
      wings.forEach((wing) => {
        wing.visible = spread >= 0.5;
        wing.rotation.x = -Math.sign(wing.scale.z) * p.flap;
      });
    },
    dispose() {
      // Geometry and plumage are cached for the next bird of this species.
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose();
      });
    },
  };
}
export function releaseBirds() {
  for (const model of models.values())
    for (const part of Object.values(model)) part.dispose();
  models.clear();
  barbs?.dispose();
  barbs = undefined;
}
