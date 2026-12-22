// A working glasshouse: real benches, and stock that changes with the season.
import * as THREE from "three";
import { bake, foliage, leaf, limb, merged, mix, noiseField, release, Scatter, seeded, sheet, smooth, texture, tint } from "./kit";
import { stock, type Plant } from "./nursery";
import type { Exhibit, Room, RoomOptions } from "./room";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function createGlasshouse({ season }: RoomOptions): Room {
  const group = new THREE.Group(),
    random = seeded(611),
    noise = noiseField(43),
    wind = { value: 0 },
    tone = new THREE.Color();
  const shade = (colour: string, amount = 0.16) =>
    tone.set(colour).offsetHSL((random() - 0.5) * 0.02, (random() - 0.5) * 0.06, (random() - 0.5) * amount * 0.5);

  const grain = bake(256, 256, (u, v) => {
    const k = 0.68 + 0.42 * noise(u * 5 + noise(u * 4, v * 9) * 1.4, v * 64) * (0.8 + 0.3 * noise(u * 64, v * 128));
    return [176 * k, 134 * k, 93 * k];
  });
  const timber = new THREE.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: 0.7, roughness: 0.82 });
  const solid = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const planks: THREE.BufferGeometry[] = [];
  const board = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z),
      uv = g.attributes.uv,
      at = g.attributes.position,
      shift = random();
    // Run the grain along whichever way the board is longest.
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (d > w ? at.getZ(i) : at.getX(i)) * 0.9 + shift, (d > w ? at.getX(i) : at.getZ(i)) * 1.1 + at.getY(i) * 1.6 + shift);
    planks.push(g);
  };
  // Two benches run back either side of a paved aisle.
  const top = -0.3,
    path = -0.66,
    length = 6.4;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) board(s * (0.33 + i * 0.112), top - 0.011, -0.42 - length / 2, 0.1, 0.022, length);
    board(s * 0.285, top - 0.04, -0.42 - length / 2, 0.02, 0.07, length);
    board(s * 0.78, top - 0.04, -0.42, 1.02, 0.07, 0.022);
    for (let i = 0; i < 8; i++) board(s * 0.33, top - 0.25, -0.6 - i * 0.85, 0.045, 0.4, 0.045);
  }
  solid(merged(planks), timber);

  const clay = new THREE.MeshStandardMaterial({
    map: bake(128, 128, (u, v) => {
      const k = 0.72 + 0.4 * noise(u * 64, v * 12) + 0.18 * noise(u * 12, v * 64);
      return [186 * k, 101 * k, 66 * k];
    }),
    roughness: 0.94,
  });
  const potShape = (r: number, h: number) =>
    new THREE.LatheGeometry(
      [[0, 0], [0.7, 0], [0.76, 0.03], [0.93, 0.75], [1.04, 0.76], [1.06, 0.79], [1.06, 0.98], [1.03, 1], [0.95, 1], [0.93, 0.97], [0.9, 0.86], [0, 0.86]].map(([x, y]) => new THREE.Vector2(x * r, y * h)),
      36,
    );
  const potMeshes: THREE.BufferGeometry[] = [],
    compost: THREE.BufferGeometry[] = [];
  const pot = (at: THREE.Vector3, r: number, h: number) => {
    potMeshes.push(potShape(r, h).translate(at.x, at.y, at.z));
    const soil = new THREE.SphereGeometry(r * 0.92, 18, 8, 0, 6.3, 0, 1.6),
      p = soil.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.12 + 0.012 * noise(p.getX(i) * 260 + 9, p.getZ(i) * 260 + 9));
    compost.push(soil.translate(at.x, at.y + h * 0.87, at.z));
  };

  const leafSets = new Map<string, { scatter: Scatter; geometry: THREE.BufferGeometry }>();
  const leavesOf = (width: number, arch: number, tip = 1.5) => {
    const key = [width, arch, tip].join();
    let set = leafSets.get(key);
    if (!set) leafSets.set(key, (set = { scatter: new Scatter(), geometry: leaf(width, arch, tip) }));
    return set.scatter;
  };
  const stems: THREE.BufferGeometry[] = [],
    eyes = new Scatter();
  const petals = () => leavesOf(0.62, 0.16, 1.05);
  const narrow = () => leavesOf(0.26, 0.1, 1.05);

  function bloom(p: Plant, at: THREE.Vector3, up: THREE.Vector3) {
    const size = p.bloomSize,
      colour = p.bloomColours[Math.floor(random() * p.bloomColours.length)];
    const axis = up.clone().normalize();
    if (p.bloom === "bell") axis.set(random() * 0.4 - 0.2, -1, 0.35);
    if (p.bloom === "open" || p.bloom === "daisy") axis.add(V(0, 0.15, 0.95));
    axis.normalize();
    const side = new THREE.Vector3().crossVectors(axis, Math.abs(axis.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(),
      other = new THREE.Vector3().crossVectors(axis, side);
    const [count, open] = { bell: [6, 0.55], open: [6, 1.65], cup: [6, 0.24], daisy: [17, 3], spike: [0, 0], none: [0, 0] }[p.bloom];
    const twist = random() * 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + twist;
      const out = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
      const way = axis.clone().addScaledVector(out, open);
      const base = at.clone().addScaledVector(out, size * 0.08);
      (p.bloom === "daisy" ? narrow() : petals()).add(base, way, size * (0.94 + random() * 0.12), Math.atan2(out.x, out.z), shade(colour, 0.1), p.bloom === "cup" ? 1.15 : 1);
    }
    if (p.bloom === "open" || p.bloom === "daisy")
      eyes.add(at.clone().addScaledVector(axis, size * 0.1), axis, size * (p.bloom === "daisy" ? 0.3 : 0.17), 0, tone.set("#e6b63a"));
  }

  function grow(p: Plant, at: THREE.Vector3, size = 1) {
    const scatter = leavesOf(p.leafWidth, p.strap ? 0.5 : 0.22, p.strap ? 2 : 1.35);
    if (p.strap)
      for (let i = 0; i < p.stems * 1.6; i++) {
        const a = i * 2.4 + random();
        const way = V(Math.cos(a) * (0.25 + random() * 0.55), 1, Math.sin(a) * (0.25 + random() * 0.55));
        scatter.add(at.clone().add(V(Math.cos(a) * 0.02, 0, Math.sin(a) * 0.02)), way, p.leafSize * size * (0.65 + random() * 0.45), Math.PI / 2 - a, shade(p.leafColour));
      }
    if (p.strap && p.bloom === "none") return;
    for (let i = 0; i < p.stems; i++) {
      const a = i * 2.4,
        reach = Math.sqrt((i + 0.4) / p.stems);
      const tall = p.height * size * (1 - 0.33 * reach * reach) * (0.82 + random() * 0.28);
      const tip = at.clone().add(V(Math.cos(a) * reach * p.spread * size, tall, Math.sin(a) * reach * p.spread * size * 0.85));
      const knee = at.clone().lerp(tip, 0.5).add(V(Math.cos(a) * reach * -0.02, tall * 0.1, 0));
      const start = at.clone().add(V(Math.cos(a) * 0.018, 0, Math.sin(a) * 0.018));
      const curve = new THREE.CatmullRomCurve3([start, knee, tip]);
      stems.push(tint(limb([start, knee, tip], 0.0026, 0.0014, random, 5), shade(p.leafColour)));
      const way = V(0, 0, 0);
      for (let k = 0; k < p.leaves; k++) {
        const t = 0.12 + 0.86 * ((k + random() * 0.5) / p.leaves),
          turn = k * 2.4 + i;
        way.set(Math.cos(turn), 0.55 + random() * 0.5, Math.sin(turn));
        scatter.add(curve.getPoint(t), way, p.leafSize * size * (0.75 + random() * 0.4) * (1.1 - 0.35 * t), Math.PI / 2 - turn, shade(p.leafColour));
      }
      if (p.bloom === "spike") {
        for (let k = 0; k < 26; k++) {
          const t = 1 - (k / 26) * 0.24,
            turn = k * 2.4;
          way.set(Math.cos(turn), 0.5, Math.sin(turn));
          petals().add(curve.getPoint(t), way, p.bloomSize * (0.7 + (k / 26) * 0.6), turn, shade(p.bloomColours[k % p.bloomColours.length]), 1.3);
        }
      } else if (p.bloom !== "none" && i % 4 !== 3) bloom(p, tip, tip.clone().sub(knee));
    }
    }

  const plants = stock[season],
    exhibits: Exhibit[] = [];
  const labelBoards: [string, THREE.Vector3][] = [];
  const spots: [number, number, number][] = [
    [-0.42, -0.66, 0.078], [0.44, -0.62, 0.074], [-0.5, -1.12, 0.088],
    [0.52, -1.1, 0.092], [-0.47, -1.72, 0.1],
  ];
  // Shortest plants go nearest the glass, as anyone laying out a bench would.
  const order = [...plants].sort((a, b) => a.height - b.height);
  order.forEach((p, i) => {
    const [x, z, r] = spots[i],
      h = r * 1.62,
      at = V(x, top, z);
    pot(at, r, h);
    grow(p, at.clone().add(V(0, h * 0.9, 0)));
    labelBoards.push([p.name, at.clone().add(V(r * 0.2, h * 0.86, r * 0.85))]);
    const centre = at.clone().add(V(0, h + p.height * 0.45, 0));
    exhibits.push({ id: p.name, at: () => centre.clone(), radius: Math.max(0.12, p.height * 0.56) });
  });
  // The rest of the stock fills both benches all the way down.
  for (const s of [-1, 1])
    for (let row = 0; row < 15; row++)
      for (let column = 0; column < 4; column++) {
        const x = s * (0.42 + column * 0.225 + (random() - 0.5) * 0.05),
          z = -0.6 - row * 0.4 + (random() - 0.5) * 0.09;
        if (spots.some(([a, b]) => Math.hypot(a - x, b - z) < 0.21) || (row < 2 && column > 2)) continue;
        const r = 0.058 + random() * 0.026,
          at = V(x, top, z);
        pot(at, r, r * 1.62);
        const p = order[(row + (s > 0 ? 2 : 0) + (column >> 1)) % order.length];
        // Fewer stems down the aisle, where the detail cannot be seen.
        const far = row > 5;
        grow(far ? { ...p, stems: Math.ceil(p.stems * 0.45), leaves: Math.ceil(p.leaves * 0.45), leafSize: p.leafSize * 1.35, bloomSize: p.bloomSize * 1.4 } : p, at.clone().add(V(0, r * 1.45, 0)), (0.78 + random() * 0.4) * (1 + column * 0.1));
      }

  // Paving, with moss in the joints.
  const slabs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 17; i++)
    for (const s of [-1, 0, 1])
      slabs.push(tint(new THREE.BoxGeometry(0.27, 0.03, 0.4).rotateY((random() - 0.5) * 0.03).translate(s * 0.28 + (i % 2 ? 0.05 : -0.05), path - 0.015 + random() * 0.006, -0.5 - i * 0.415), tone.set(0x8b867b).multiplyScalar(0.62 + random() * 0.4)));
  slabs.push(tint(new THREE.BoxGeometry(4.4, 0.02, 7.6).translate(0, path - 0.026, -4), 0x33401f));
  solid(merged(slabs), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, bumpMap: grain, bumpScale: 0.6 }));

  // A small tree in blossom, or in the leaf of the season, stands down the aisle.
  const canopy = leavesOf(0.62, 0.16, 1.05),
    crown: Record<typeof season, string[]> = {
      winter: ["#f3dfe4", "#e6b6c4", "#d98fa8"], spring: ["#f7d3df", "#ee9fbb", "#fbeff2"],
      summer: ["#5f8a3a", "#7ba64a", "#f2a93b"], autumn: ["#c8542a", "#dd8a32", "#a33a26"],
    };
  const branches: THREE.BufferGeometry[] = [];
  for (const [x, z, tall] of [[-0.2, -3.5, 1.35], [0.24, -5.3, 1.5]]) {
    const foot = V(x, path, z);
    pot(foot, 0.17, 0.27);
    const fork = V(x + 0.03, path + 0.27 + tall * 0.42, z);
    branches.push(limb([foot.clone().add(V(0, 0.2, 0)), V(x - 0.02, path + 0.5, z), fork], 0.026, 0.018, random));
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        reach = 0.16 + random() * 0.3;
      const end = V(x + Math.cos(a) * reach, path + 0.35 + tall * (0.62 + random() * 0.36), z + Math.sin(a) * reach);
      const points = [fork, fork.clone().lerp(end, 0.5).add(V(Math.cos(a) * 0.05, -0.02, 0)), end];
      branches.push(limb(points, 0.01, 0.0025, random, 6));
      const curve = new THREE.CatmullRomCurve3(points);
      for (let k = 0; k < 62; k++) {
        const at = curve.getPoint(0.3 + 0.7 * random()).add(V((random() - 0.5) * 0.13, (random() - 0.5) * 0.12, (random() - 0.5) * 0.13));
        canopy.add(at, V(random() - 0.5, random() - 0.3, random() - 0.2), 0.022 + random() * 0.018, random() * 6, shade(crown[season][Math.floor(random() * 3)], 0.1));
      }
    }
  }
  solid(merged(branches), new THREE.MeshStandardMaterial({ color: 0x4b3527, roughness: 0.9 }));

  // Seed trays: rows of cells, mostly germinated.
  const trays: THREE.BufferGeometry[] = [];
  const seedling = leavesOf(0.62, 0.1, 1.1);
  for (const [cx, cz] of [[-0.72, -0.56], [0.74, -0.56]]) {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const x = cx + (i - 2.5) * 0.041,
          z = cz + (j - 1.5) * 0.041;
        trays.push(tint(new THREE.CylinderGeometry(0.019, 0.013, 0.042, 4, 1).rotateY(Math.PI / 4).translate(x, top + 0.021, z), 0x15181a));
        trays.push(tint(new THREE.SphereGeometry(0.0145, 6, 4).scale(1, 0.4, 1).translate(x, top + 0.041, z), 0x2a1c13));
        if (random() < 0.86) {
          const tall = 0.012 + random() * 0.02,
            a = random() * 6;
          for (const s of [0, Math.PI]) seedling.add(V(x, top + 0.042 + tall, z), V(Math.cos(a + s), 0.6, Math.sin(a + s)), 0.014 + random() * 0.007, 0, tone.setHSL(0.25, 0.5, 0.26 + random() * 0.08));
          stems.push(tint(new THREE.CylinderGeometry(0.0008, 0.001, tall, 4).translate(x, top + 0.042 + tall / 2, z), 0x6d9148));
        }
      }
  }
  solid(merged(trays), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));

  // Hanging baskets drop trailing foliage into the top corners of the view.
  const trail = leavesOf(0.6, 0.2, 1.3);
  for (const [x, z] of [[-0.62, -1.15], [0.68, -1.75], [-0.72, -3], [0.74, -4.1]]) {
    potMeshes.push(new THREE.SphereGeometry(0.13, 24, 12, 0, 6.3, Math.PI / 2, 1.5).translate(x, 0.52, z));
    for (let i = 0; i < 46; i++) {
      const a = random() * 6.28,
        drop = 0.1 + random() * 0.32;
      const points = [V(x, 0.54, z), V(x + Math.cos(a) * 0.15, 0.55, z + Math.sin(a) * 0.15), V(x + Math.cos(a) * 0.19, 0.54 - drop, z + Math.sin(a) * 0.19)];
      const curve = new THREE.CatmullRomCurve3(points);
      stems.push(tint(limb(points, 0.0015, 0.0008, random, 4), 0x56713c));
      for (let k = 0; k < 13; k++) trail.add(curve.getPoint(0.2 + 0.8 * (k / 13)), V(random() - 0.5, random() - 0.4, random() - 0.3), 0.03 + random() * 0.018, random() * 6, tone.setHSL(0.24 + random() * 0.05, 0.42, 0.17 + random() * 0.11));
    }
    for (const s of [-1, 1]) stems.push(tint(limb([V(x + s * 0.12, 0.52, z), V(x + s * 0.05, 0.8, z), V(x, 1.2, z)], 0.002, 0.002, random, 5), 0x2a2d2e));
  }

  solid(merged(potMeshes), clay);
  solid(merged(compost), new THREE.MeshStandardMaterial({ color: 0x24180f, roughness: 1 }));
  solid(merged(stems), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
  const green = foliage(wind, { roughness: 0.55 });
  for (const { scatter, geometry } of leafSets.values()) group.add(scatter.build(geometry, green));
  group.add(eyes.build(new THREE.SphereGeometry(1, 10, 6).scale(1, 0.5, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 })));

  // Hand-written stakes in the featured pots.
  for (const [name, at] of labelBoards) {
    const ctx = sheet(256, 72);
    ctx.fillStyle = "#efece0";
    ctx.fillRect(0, 0, 256, 72);
    ctx.fillStyle = "#23272b";
    ctx.font = `italic 600 ${name.length > 13 ? 24 : 34}px "Space Grotesk", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(name, 12, 38, 232);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.024, 0.0014), new THREE.MeshStandardMaterial({ map: texture(ctx), roughness: 0.6 }));
    tag.position.copy(at).add(V(0, 0.034, 0));
    tag.rotation.set(-0.16, -at.x * 0.5, (random() - 0.5) * 0.16);
    tag.castShadow = true;
    group.add(tag);
    const stake = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.05, 0.0012), new THREE.MeshStandardMaterial({ color: 0xe5e2d6, roughness: 0.6 }));
    stake.position.copy(at).add(V(0, 0.004, -0.001));
    group.add(stake);
  }

  // Watering can on the front bench.
  const metal = new THREE.MeshStandardMaterial({ color: 0x5f7f78, metalness: 0.6, roughness: 0.42, side: THREE.DoubleSide });
  const can = new THREE.Group();
  can.position.set(0.07, path, -2.3);
  can.rotation.y = 0.5;
  can.scale.setScalar(1.5);
  group.add(can);
  const piece = (g: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(g, metal);
    m.castShadow = m.receiveShadow = true;
    can.add(m);
  };
  piece(new THREE.CylinderGeometry(0.064, 0.072, 0.13, 28, 1, true).translate(0, 0.065, 0));
  piece(new THREE.CylinderGeometry(0.03, 0.064, 0.014, 28).translate(0.012, 0.135, 0));
  const pipe = (points: THREE.Vector3[], radius: number) => piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, radius, 10));
  pipe([V(-0.06, 0.03, 0), V(-0.13, 0.1, 0), V(-0.21, 0.19, 0)], 0.0095);
  pipe([V(0.02, 0.135, 0), V(0.05, 0.2, 0), V(0.11, 0.16, 0), V(0.07, 0.05, 0)], 0.006);
  piece(new THREE.CylinderGeometry(0.029, 0.01, 0.026, 20).rotateZ(0.85).translate(-0.217, 0.197, 0));

  // Arched frame, glazed on every side and lit by the sky beyond it.
  const bars: THREE.BufferGeometry[] = [];
  const wide = 1.42,
    eaves = 0.62;
  const arch = [V(-wide, path, 0), V(-wide, eaves, 0), V(-wide * 0.74, 1.12, 0), V(0, 1.42, 0), V(wide * 0.74, 1.12, 0), V(wide, eaves, 0), V(wide, path, 0)];
  for (let i = 0; i < 9; i++)
    bars.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arch, false, "catmullrom", 0.28), 60, 0.019, 8).translate(0, 0, -0.55 - i * 0.82));
  for (const [x, y] of [[-wide, 0.1], [wide, 0.1], [-wide, eaves], [wide, eaves], [-0.78, 1.24], [0.78, 1.24], [0, 1.42]]) bars.push(new THREE.CylinderGeometry(0.011, 0.011, 7, 8).rotateX(Math.PI / 2).translate(x, y, -3.9));
  for (let i = -3; i <= 3; i++) bars.push(new THREE.CylinderGeometry(0.012, 0.012, 2.2, 8).translate(i * 0.4, 0.4, -7.1));
  for (const y of [0.05, 0.62]) bars.push(new THREE.CylinderGeometry(0.012, 0.012, 2.9, 8).rotateZ(Math.PI / 2).translate(0, y, -7.1));
  solid(merged(bars), new THREE.MeshStandardMaterial({ color: 0xb9c0bb, roughness: 0.45, metalness: 0.3 }));
  // Climbers follow two of the arches.
  const climb = leavesOf(0.75, 0.15, 1.2);
  for (const z of [-1.37, -3.01, -4.65]) {
    const curve = new THREE.CatmullRomCurve3(arch.map((q) => q.clone().setZ(z)), false, "catmullrom", 0.28);
    for (let k = 0; k < 520; k++) {
      const at = curve.getPoint(0.04 + 0.92 * random()).add(V((random() - 0.5) * 0.13, (random() - 0.5) * 0.12, (random() - 0.5) * 0.13));
      climb.add(at, V(random() - 0.5, random() - 0.7, random()), 0.04 + random() * 0.028, random() * 6, tone.setHSL(0.22 + random() * 0.07, 0.42, 0.13 + random() * 0.13));
    }
  }
  const skyTop = { value: new THREE.Color() },
    skyLow = { value: new THREE.Color() };
  const glazing = new THREE.Mesh(
    new THREE.BoxGeometry(6, 4, 7.8).translate(0, 0.3, -4.1),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { top: skyTop, low: skyLow },
      vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 p;uniform vec3 top,low;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
float noise(vec2 q){vec2 i=floor(q),f=fract(q);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 q=vec2(p.x+p.z,p.y);
  vec3 sky=mix(low,top,smoothstep(0.,1.6,p.y));
  float hedge=.16+.22*noise(q*vec2(1.7,.4))+.09*noise(q*vec2(6.,1.));
  sky=mix(sky,sky*vec3(.34,.44,.3),smoothstep(hedge+.07,hedge-.07,p.y)*.82);
  gl_FragColor=vec4(sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    }),
  );
  group.add(glazing);

  // Overhead misting, set off by the watering can.
  let rain = 0;
  const fall = new Float32Array(1400 * 6);
  for (let i = 0; i < 1400; i++) {
    const x = (random() - 0.5) * 2.7,
      z = -0.4 - random() * 5;
    fall.set([x, 0, z, x, 0, z], i * 6);
  }
  const drops = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(fall, 3)),
    new THREE.LineBasicMaterial({ color: 0xe4f2f7, transparent: true, depthWrite: false }),
  );
  drops.frustumCulled = false;
  drops.visible = false;
  group.add(drops);

  const night = new THREE.Color(0x0d1828),
    dawn = new THREE.Color(0xf0b184),
    noon = new THREE.Color(season === "summer" ? 0xbfdcf0 : season === "winter" ? 0xc6d4da : 0xcadde0);
  return {
    title: "Glasshouse",
    group,
    exhibits: () => [...exhibits, { id: "egg:can", at: () => V(0.07, path + 0.12, -2.3), radius: 0.16 }],
    poke() {
      rain = 1;
      return "Stock watered. Nobody will log it, of course.";
    },
    mood(day) {
      const golden = 1 - smooth(0.25, 0.95, day);
      return {
        sun: { color: tone.set(season === "winter" ? 0xffe9cb : 0xfff4df).lerp(dawn, golden * 0.75).getHex(), intensity: mix(2.4, season === "winter" ? 13 : 17, day), at: [1.1, 1.75, -0.7], aim: [-0.2, -0.3, -1.9] },
        fill: { color: 0xffc78a, intensity: mix(1.15, 0.5, day), at: [-0.62, 0.55, -0.4] },
        back: { color: day > 0.1 ? 0xdce9ec : 0x7a9bd6, intensity: mix(1.4, 5, day), at: [0.1, 0.95, -4.4] },
        sky: day > 0.1 ? 0xdde9ec : 0x5a74a4,
        ground: 0x5a4a35,
        ambient: mix(0.12, 0.55, day),
        reflections: mix(0.07, 0.26, day),
      };
    },
    step({ time, dt, still, day }) {
      rain = still ? 0 : Math.max(0, rain - dt / 5);
      drops.visible = rain > 0;
      if (rain) {
        const p = drops.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 2) {
          const y = 1.2 - ((time * 2.6 + i * 0.137) % 1.9);
          p.setY(i, y);
          p.setY(i + 1, y - 0.05);
        }
        p.needsUpdate = true;
        drops.material.opacity = 0.42 * Math.min(1, rain * 4, (1 - rain) * 8);
      }
      wind.value = still ? 0 : time;
      const golden = 1 - smooth(0.2, 0.9, day);
      skyTop.value.copy(night).lerp(noon, day * 0.55);
      skyLow.value.copy(night).multiplyScalar(1.6).lerp(tone.copy(noon).lerp(dawn, golden), day * 0.75);
    },
    dispose() {
      drops.geometry.dispose();
      drops.material.dispose();
      release(group);
    },
  };
}
