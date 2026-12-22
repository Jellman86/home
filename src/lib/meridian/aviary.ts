// A planted flight room. The birds aboard are the species the feeder has seen.
import * as THREE from "three";
import { createBird, modelled, releaseBirds, type Bird } from "./birds";
import { bake, foliage, leaf, limb, merged, mix, noiseField, release, Scatter, seeded, smooth, tint } from "./kit";
import type { Mood, Room, Tick } from "./room";

type Perch = { at: THREE.Vector3; facing: number; big: boolean; front?: boolean };
type Resident = {
  bird: Bird;
  perch: number;
  from: THREE.Vector3;
  heading: number;
  aim: number;
  flight: number;
  duration: number;
  wait: number;
  look: number;
  lookAim: number;
  nod: number;
  nodAim: number;
  glance: number;
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const large = 0.2;

export function createAviary(): Room & { setFlock(names: string[]): void } {
  const group = new THREE.Group(),
    random = seeded(4127),
    noise = noiseField(29),
    wind = { value: 0 };

  // Living ground, banked towards the back so it reads through a small window.
  const height = (x: number, z: number) =>
    -0.6 +
    0.3 * smooth(-0.5, -2.7, z) +
    0.16 * smooth(-2.7, -7, z) +
    0.09 * noise(x * 1.8 + 9, z * 1.8 + 4) +
    0.03 * noise(x * 7, z * 7);
  const ground = new THREE.PlaneGeometry(6, 8, 100, 130);
  ground.rotateX(-Math.PI / 2).translate(0, 0, -4.1);
  const p = ground.attributes.position,
    colours = new Float32Array(p.count * 3);
  const soil = new THREE.Color(0x3a2a1c),
    moss = new THREE.Color(0x4c6128),
    c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, height(x, z));
    c.copy(soil)
      .lerp(moss, smooth(0.35, 0.65, noise(x * 3 + 3, z * 3)))
      .multiplyScalar(0.7 + 0.6 * noise(x * 24, z * 24))
      .toArray(colours, i * 3);
  }
  ground.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  ground.computeVertexNormals();
  const grit = bake(256, 256, (u, v) => 90 + 150 * noise(u * 64, v * 64), false);
  grit.repeat.set(5, 4);
  const floor = new THREE.Mesh(
    ground,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, bumpMap: grit, bumpScale: 2.2 }),
  );
  floor.receiveShadow = true;
  group.add(floor);

  const barkMap = bake(128, 256, (u, v) => {
    const ridge = noise(u * 10 + 3 * noise(u * 6, v * 5), v * 64 * 0.12);
    const k = 0.42 + 0.72 * ridge * (0.8 + 0.2 * noise(u * 40, v * 60));
    return [122 * k, 99 * k, 76 * k];
  });
  barkMap.repeat.set(1, 3);
  const bark = new THREE.MeshStandardMaterial({ map: barkMap, bumpMap: barkMap, bumpScale: 1.6, roughness: 0.92 });
  const wood = (parts: THREE.BufferGeometry[]) => {
    const mesh = new THREE.Mesh(merged(parts), bark);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };

  // Two hazels frame the opening; their long boughs make the perches.
  const foliageLeaves = new Scatter(),
    tone = new THREE.Color();
  const branches: THREE.BufferGeometry[] = [],
    perches: Perch[] = [];
  function bough(points: THREE.Vector3[], from: number, to: number, twigs: number, leafy: number) {
    branches.push(limb(points, from, to, random));
    const curve = new THREE.CatmullRomCurve3(points);
    for (let i = 0; i < twigs; i++) {
      const at = mix(0.3, 1, (i + random() * 0.6) / twigs);
      const start = curve.getPoint(Math.min(1, at)),
        along = curve.getTangent(Math.min(1, at));
      const out = V(
        along.x * 0.6 + (random() - 0.5) * 1.3,
        0.35 + random() * 0.8,
        (random() - 0.5) * 1.5,
      ).normalize();
      const length = 0.16 + random() * 0.26;
      const tip = start.clone().addScaledVector(out, length);
      const middle = start.clone().lerp(tip, 0.5).add(V(0, 0.03, 0));
      branches.push(limb([start, middle, tip], 0.0075, 0.0025, random, 6));
      for (let k = 0; k < leafy * 2; k++) {
        const s = 0.15 + 0.85 * (k / leafy / 2);
        const where = start.clone().lerp(tip, s).add(V((random() - 0.5) * 0.08, (random() - 0.5) * 0.07, (random() - 0.5) * 0.08));
        const way = V(out.x + (random() - 0.5) * 2, out.y * 0.4 + (random() - 0.6), out.z + (random() - 0.5) * 2);
        tone.setHSL(0.2 + random() * 0.09, 0.42 + random() * 0.16, 0.16 + random() * 0.15);
        foliageLeaves.add(where, way, 0.032 + random() * 0.034, random() * 6, tone);
      }
    }
    return curve;
  }
  const perchOn = (curve: THREE.CatmullRomCurve3, at: number, thickness: number, facing: number, big = false, front = false) =>
    perches.push({ at: curve.getPoint(at).add(V(0, thickness, 0)), facing, big, front });

  const left = V(-1.12, height(-1.12, -1.2), -1.2),
    right = V(1.16, height(1.16, -1.55), -1.55);
  bough([left, V(-1.02, 0, -1.2), V(-1.08, 0.5, -1.25), V(-0.92, 1.05, -1.3)], 0.075, 0.035, 9, 10);
  bough([right, V(1.08, 0, -1.5), V(1.16, 0.55, -1.5), V(1, 1.1, -1.55)], 0.085, 0.04, 10, 10);
  const low = bough([V(-1.05, -0.16, -1.2), V(-0.66, -0.13, -0.98), V(-0.2, -0.17, -0.82), V(0.17, -0.1, -0.74)], 0.03, 0.009, 5, 4);
  const mid = bough([V(1.09, -0.02, -1.5), V(0.75, 0.05, -1.3), V(0.32, 0.03, -1.16), V(-0.05, 0.11, -1.12)], 0.034, 0.012, 6, 5);
  const high = bough([V(-1.06, 0.36, -1.24), V(-0.6, 0.39, -1.42), V(-0.1, 0.34, -1.55), V(0.42, 0.42, -1.62)], 0.032, 0.012, 9, 9);
  const front = bough([V(1.3, -0.4, -0.7), V(0.86, -0.24, -0.6), V(0.5, -0.24, -0.5), V(0.24, -0.17, -0.46)], 0.02, 0.006, 3, 3);
  perchOn(low, 0.4, 0.021, 0.25, true, true);
  perchOn(low, 0.72, 0.014, 0.4, true, true);
  perchOn(low, 0.93, 0.01, 0.35, false, true);
  perchOn(mid, 0.38, 0.025, Math.PI - 0.35, true);
  perchOn(mid, 0.78, 0.016, Math.PI + 0.3, true, true);
  perchOn(mid, 0.95, 0.013, 0.3);
  perchOn(high, 0.36, 0.022, 0.3, true);
  perchOn(high, 0.62, 0.018, Math.PI - 0.4, true);
  perchOn(high, 0.88, 0.014, Math.PI + 0.2);
  perchOn(front, 0.62, 0.01, Math.PI - 0.5);
  perchOn(front, 0.93, 0.007, 0.45);
  // Trees stand in receding ranks, so the wood shifts as you look around it.
  for (let i = 0; i < 26; i++) {
    const z = -2.35 - (i / 26) * 4.9,
      x = (((i * 0.618) % 1) - 0.5) * (3.4 + -z * 0.42) + (random() - 0.5) * 0.3,
      y = height(x, z) - 0.05;
    const lean = (random() - 0.5) * 0.35,
      girth = 0.045 + random() * 0.07;
    const trunk = [V(x, y, z), V(x + lean * 0.3, y + 0.9, z), V(x + lean * 0.5, y + 1.8, z), V(x + lean, y + 3, z)];
    branches.push(limb(trunk, girth, girth * 0.62, random, 11));
    const line = new THREE.CatmullRomCurve3(trunk);
    for (let k = 0; k < 5; k++) {
      const start = line.getPoint(0.2 + k * 0.1 + random() * 0.05),
        a = random() * 6.28;
      const end = start.clone().add(V(Math.cos(a) * (0.35 + random() * 0.4), 0.12 + random() * 0.32, Math.sin(a) * 0.4));
      const points = [start, start.clone().lerp(end, 0.5).add(V(0, 0.05, 0)), end];
      branches.push(limb(points, 0.016, 0.004, random, 6));
      const spray = new THREE.CatmullRomCurve3(points);
      for (let n = 0; n < 44; n++) {
        tone.setHSL(0.21 + random() * 0.08, 0.36, 0.09 + random() * 0.12);
        foliageLeaves.add(spray.getPoint(0.25 + random() * 0.75).add(V((random() - 0.5) * 0.24, (random() - 0.5) * 0.2, (random() - 0.5) * 0.24)), V(random() - 0.5, random() - 0.65, random() - 0.3), 0.05 + random() * 0.045, random() * 6, tone);
      }
    }
  }
  wood(branches);

  // Ground cover: ferns, grasses and ivy at the edges, moss through the middle.
  const fronds = new Scatter(),
    blades = new Scatter(),
    litter = new Scatter();
  for (let i = 0; i < 46; i++) {
    const deep = i >= 24,
      edge = !deep && i % 3 !== 0;
    const x = edge ? (i % 2 ? 1 : -1) * (0.55 + random() * 1.25) : (random() - 0.5) * (deep ? 4.4 : 2.6);
    const z = edge ? -0.5 - random() * 1.9 : deep ? -3 - random() * 3.4 : -2.2 - random() * 0.9;
    const base = V(x, height(x, z), z),
      size = 0.24 + random() * 0.3,
      hue = 0.23 + random() * 0.08;
    for (let k = 0; k < 9; k++) {
      const turn = (k / 9) * Math.PI * 2 + random() * 0.4;
      const rise = 0.8 + random() * 0.7;
      const out = V(Math.cos(turn), rise, Math.sin(turn)).normalize();
      // Leaflets along an arching stem.
      for (let j = 1; j < 14; j++) {
        const t = j / 14;
        const at = base.clone().addScaledVector(out, size * t).add(V(0, -size * 0.55 * t * t, 0));
        for (const s of [-1, 1]) {
          const across = V(-Math.sin(turn) * s, -0.12, Math.cos(turn) * s).addScaledVector(out, 0.45);
          tone.setHSL(hue, 0.46, 0.13 + 0.12 * t + random() * 0.04);
          fronds.add(at, across, size * 0.27 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)), 0, tone, 0.8);
        }
      }
    }
  }
  for (let i = 0; i < 1500; i++) {
    const x = (random() - 0.5) * 4.6,
      z = -0.35 - random() ** 1.4 * 5;
    if (noise(x * 3 + 3, z * 3) < 0.44) continue;
    tone.setHSL(0.19 + random() * 0.08, 0.45, 0.14 + random() * 0.13);
    blades.add(V(x, height(x, z) - 0.005, z), V((random() - 0.5) * 0.8, 1, (random() - 0.5) * 0.8), 0.04 + random() * 0.085, random() * 6, tone, 0.3);
  }
  for (let i = 0; i < 230; i++) {
    const x = (random() - 0.5) * 3.6,
      z = -0.3 - random() * 2.3;
    tone.setHSL(0.055 + random() * 0.06, 0.55, 0.13 + random() * 0.16);
    litter.add(V(x, height(x, z) + 0.008, z), V(random() - 0.5, 0.08, random() - 0.5), 0.045 + random() * 0.03, random() * 6, tone);
  }
  const leafShape = leaf(0.66, 0.2, 1.2),
    blade = leaf(0.3, 0.45, 2);
  const green = foliage(wind);
  group.add(
    foliageLeaves.build(leafShape, green),
    fronds.build(leaf(0.36, 0.15, 1.8), green),
    blades.build(blade, green),
    litter.build(leaf(0.6, 0.5, 1.2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 })),
  );

  // Stones and a shallow bath beside the feeder.
  const stones: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    const x = (random() - 0.5) * 2.9,
      z = -0.42 - random() * 1.7,
      s = 0.02 + random() ** 3 * 0.12;
    const g = new THREE.SphereGeometry(s, 22, 16),
      q = g.attributes.position;
    for (let k = 0; k < q.count; k++) {
      const n = 0.72 + 0.5 * noise((q.getX(k) / s) * 1.7 + i, (q.getY(k) / s) * 1.7 + (q.getZ(k) / s) * 1.3);
      q.setXYZ(k, q.getX(k) * n * 1.25, q.getY(k) * n * 0.62, q.getZ(k) * n);
    }
    g.computeVertexNormals();
    stones.push(tint(g.translate(x, height(x, z) + s * 0.2, z), new THREE.Color(0x77776d).multiplyScalar(0.55 + random() * 0.6)));
  }
  const rock = new THREE.Mesh(merged(stones), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, bumpMap: grit, bumpScale: 1 }));
  rock.castShadow = rock.receiveShadow = true;
  group.add(rock);

  // The feeder, and the camera that watches it.
  const feeder = new THREE.Group();
  feeder.position.set(0.43, 0.2, -0.78);
  group.add(feeder);
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa09f, metalness: 0.9, roughness: 0.32 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = feeder) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  add(new THREE.CylinderGeometry(0.0015, 0.0015, 1.2, 5), steel, 0, 0.72, 0);
  add(new THREE.CylinderGeometry(0.012, 0.047, 0.035, 28), steel, 0, 0.135, 0);
  add(new THREE.CylinderGeometry(0.043, 0.036, 0.03, 28), steel, 0, -0.13, 0);
  add(new THREE.CylinderGeometry(0.085, 0.078, 0.012, 32), steel, 0, -0.152, 0);
  const seeds = new Scatter();
  for (let i = 0; i < 620; i++) {
    const a = random() * 6.28,
      r = 0.03 * Math.sqrt(random()) + 0.004;
    tone.set(["#c69a4e", "#e2c078", "#3b3029", "#9b6b38"][Math.floor(random() * 4)]);
    seeds.add(V(Math.cos(a) * r, -0.11 + random() * 0.17, Math.sin(a) * r), V(random() - 0.5, random() - 0.5, random() - 0.5), 0.0055, 0, tone);
  }
  feeder.add(seeds.build(new THREE.SphereGeometry(0.62, 6, 4), new THREE.MeshStandardMaterial({ roughness: 0.6 })));
  const tube = add(
    new THREE.CylinderGeometry(0.037, 0.037, 0.245, 28, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xe9f3f2, transparent: true, opacity: 0.2, roughness: 0.06, depthWrite: false }),
    0, 0, 0,
  );
  tube.castShadow = false;
  for (const [y, turn] of [[-0.085, 0.35], [0.005, 1.9]]) {
    const rail = add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.19, 8), steel, 0, y, 0);
    rail.rotation.set(0, turn, Math.PI / 2);
  }
  perches.push({ at: V(0.43 + 0.075, 0.2 - 0.081, -0.79), facing: Math.PI, big: false });
  for (const [x, z, facing] of [[-0.42, -1.0, 0.3], [0.02, -1.45, 2.7], [0.62, -1.15, 3.5], [-0.12, -0.62, 0.7]])
    perches.push({ at: V(x, height(x, z) + 0.006, z), facing, big: true });

  const watcher = new THREE.Group();
  watcher.position.set(-0.78, 0.5, -0.72);
  watcher.lookAt(feeder.position);
  group.add(watcher);
  const shell = new THREE.MeshStandardMaterial({ color: 0xd9dcda, roughness: 0.42 });
  add(new THREE.CapsuleGeometry(0.032, 0.085, 6, 20).rotateX(Math.PI / 2), shell, 0, 0, 0, watcher);
  add(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 0.08 }), 0, 0, 0.072, watcher);
  const record = add(new THREE.SphereGeometry(0.0035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a26 }), 0, 0.016, 0.077, watcher);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.7, 8), steel, 0, 0.36, -0.02, watcher);

  // Daylight panel curving round behind the last of the trees.
  const skyTop = { value: new THREE.Color() },
    skyLow = { value: new THREE.Color() };
  const panel = new THREE.Mesh(
    new THREE.CylinderGeometry(3.6, 3.6, 5, 48, 1, true, Math.PI / 2, Math.PI),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { top: skyTop, low: skyLow },
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform vec3 top,low;
void main(){
  vec3 sky=mix(low,top,smoothstep(.25,.8,v.y));
  gl_FragColor=vec4(sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    }),
  );
  panel.position.set(0, 0.6, -4.3);
  group.add(panel);

  // One of these is not a bird. It is hungry, and it is not alone for long.
  const fluff = new Scatter(),
    fur = new THREE.Color(0xa8713d);
  for (let i = 0; i < 900; i++) {
    const y = 1 - (2 * (i + 0.5)) / 900,
      a = i * 2.39996,
      ring = Math.sqrt(1 - y * y);
    const out = V(Math.cos(a) * ring, y, Math.sin(a) * ring);
    fluff.add(out.clone().multiplyScalar(0.7), out.clone().add(V((random() - 0.5) * 0.7, -0.35, (random() - 0.5) * 0.7)), 0.55 + random() * 0.25, random() * 6, tone.copy(fur).multiplyScalar(0.6 + random() * 0.75), 0.5);
  }
  const furball = fluff.build(leaf(0.3, 0.3, 2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }));
  const litterMates: THREE.Mesh[] = [];
  const breed = () => {
    const i = litterMates.length,
      spread = i ? 0.09 * Math.sqrt(i) + 0.03 : 0,
      x = -0.24 + Math.cos(i * 2.4) * spread * 1.7,
      z = -0.95 + Math.sin(i * 2.4) * spread,
      size = 0.034 + random() * 0.016;
    const m = i ? new THREE.InstancedMesh(furball.geometry, furball.material, furball.count) : furball;
    if (i) {
      m.instanceMatrix.copy(furball.instanceMatrix);
      m.instanceColor = furball.instanceColor;
      m.castShadow = m.receiveShadow = true;
    }
    m.position.set(x, height(x, Math.min(-0.4, z)) + size * 0.7, Math.min(-0.4, z));
    m.rotation.y = random() * 6;
    m.scale.setScalar(size);
    m.userData.size = size;
    litterMates.push(m);
    group.add(m);
  };
  breed();

  let residents: Resident[] = [];
  const free = (bird: Bird) =>
    perches
      .map((perch, i) => ({ perch, i }))
      .filter(({ perch, i }) =>
        !residents.some((r) => r.perch === i || (perches[r.perch].at.distanceTo(perch.at) < (r.bird.size + bird.size) * 0.62)) &&
        (bird.size < large || perch.big),
      );

  function place(r: Resident) {
    r.bird.root.position.copy(perches[r.perch].at);
    r.heading = r.aim = perches[r.perch].facing;
  }
  /** Bring one bird of the chosen species forward, asking others to move. */
  let called: string | null = null;
  function call(name: string | null, still: boolean) {
    if (name === called) return;
    called = name;
    const flock = residents.filter((r) => r.bird.name === name);
    if (!flock.length || flock.some((r) => perches[r.perch].front && !r.flight)) return;
    const r = flock[0];
    const stage = perches
      .map((perch, i) => ({ perch, i }))
      .filter(({ perch }) => perch.front && (perch.big || r.bird.size < large));
    const crowd = (i: number) => residents.filter((o) => o !== r && perches[o.perch].at.distanceTo(perches[i].at) < (o.bird.size + r.bird.size) * 0.62);
    stage.sort((a, b) => crowd(a.i).length - crowd(b.i).length);
    const target = stage[0].i;
    const displaced = crowd(target);
    r.perch = target;
    launch(r, still);
    for (const other of displaced) {
      const options = free(other.bird).filter(({ perch }) => !perch.front);
      if (!options.length) continue;
      other.perch = options[Math.floor(random() * options.length)].i;
      launch(other, still);
    }
  }
  function launch(r: Resident, still: boolean) {
    r.from.copy(r.bird.root.position);
    r.duration = 0.55 + r.from.distanceTo(perches[r.perch].at) * (0.62 + r.bird.size);
    if (!still) r.flight = 1e-4;
  }
  const flight = new THREE.Vector3();
  function live(r: Resident, { time, dt, still, day, selected }: Tick) {
    const { bird } = r,
      asleep = day < 0.06 && selected !== bird.name;
    if (still) {
      r.flight = 0;
      place(r);
    } else {
      r.wait -= dt * (asleep ? 0.06 : 1);
      r.glance -= dt;
      if (r.glance < 0) {
        // Birds look in quick, held glances rather than smooth sweeps.
        r.glance = 0.5 + random() * 2.6;
        r.lookAim = (random() - 0.5) * 2;
        r.nodAim = (random() - 0.45) * 0.45;
      }
      r.look += (r.lookAim - r.look) * Math.min(1, dt * 15);
      r.nod += (r.nodAim - r.nod) * Math.min(1, dt * 13);
      if (!r.flight && r.wait < 0 && selected !== bird.name) {
        const options = free(bird);
        r.wait = 5 + random() * 16 + bird.size * 25;
        if (options.length) {
          r.perch = options[Math.floor(random() * options.length)].i;
          launch(r, still);
        }
      }
    }
    let air = 0,
      flap = 0,
      lean = 0;
    if (r.flight) {
      const to = perches[r.perch];
      r.flight = Math.min(1, r.flight + dt / r.duration);
      const t = r.flight,
        eased = smooth(0, 1, t);
      flight.lerpVectors(r.from, to.at, eased);
      flight.y += Math.sin(Math.PI * eased) * 0.13;
      flight.z += Math.sin(Math.PI * eased) * 0.1;
      const travel = Math.atan2(-(to.at.z - r.from.z), to.at.x - r.from.x);
      r.aim = t < 0.72 ? travel : to.facing;
      bird.root.position.copy(flight);
      air = smooth(0, 0.1, t) * (1 - smooth(0.9, 1, t));
      flap = 0.2 + Math.sin(time * (bird.size < large ? 62 : 33) + bird.seed) * 0.95;
      lean = smooth(0.7, 0.92, t) * 0.65 * air;
      if (t === 1) {
        r.flight = 0;
        r.wait = 5 + random() * 18 + bird.size * 25;
      }
    }
    const turn = Math.atan2(Math.sin(r.aim - r.heading), Math.cos(r.aim - r.heading));
    r.heading += turn * Math.min(1, dt * 9);
    bird.root.rotation.y = r.heading;
    const flick = Math.max(0, Math.sin(time * 1.1 + bird.seed * 3) - 0.94) * 4;
    bird.pose({
      flight: air,
      flap,
      yaw: asleep ? 1.9 : r.look,
      nod: asleep ? -0.35 : r.nod,
      lean,
      breath: Math.sin(time * (asleep ? 1.6 : 4.2) + bird.seed) + (asleep ? 1.6 : 0),
      tail: flick * Math.sin(time * 30) * 0.3,
    });
  }

  const dawn = new THREE.Color(0xf2b27c),
    noon = new THREE.Color(0xc3d8d2),
    night = new THREE.Color(0x0e1a2b);
  return {
    title: "Aviary",
    group,
    setFlock(names) {
      for (const { bird } of residents) {
        bird.root.removeFromParent();
        bird.dispose();
      }
      residents = [];
      called = null;
      // Largest first, so pigeons and crows get the boughs that hold them.
      const order = names.filter((n) => modelled.has(n)).map((name, i) => createBird(name, i + 1));
      order.sort((a, b) => b.size - a.size);
      for (const bird of order) {
        const options = free(bird);
        if (!options.length) {
          bird.dispose();
          continue;
        }
        const r: Resident = {
          bird, perch: options[Math.floor(random() * options.length)].i, from: new THREE.Vector3(),
          heading: 0, aim: 0, flight: 0, duration: 1, wait: 2 + random() * 14,
          look: (random() - 0.5) * 1.2, lookAim: 0, nod: 0, nodAim: 0, glance: random() * 2,
        };
        place(r);
        residents.push(r);
        group.add(bird.root);
      }
    },
    exhibits: () =>
      residents.map(({ bird }) => ({
        id: bird.name,
        at: () => bird.root.position.clone().add(V(0, bird.size * 0.62, 0)),
        radius: bird.size * 0.75,
      })).concat({
        id: "egg:furball",
        at: () => furball.position.clone(),
        radius: 0.06,
      }),
    poke(id) {
      if (id !== "egg:furball") return null;
      if (litterMates.length >= 32) return "There is no trouble here. There is only more.";
      for (let n = litterMates.length; n; n--) breed();
      return litterMates.length === 2 ? "It purred. Now there are two." : litterMates.length + " of them. The seed is running low.";
    },
    mood(day): Mood {
      const low = 1 - smooth(0.25, 0.95, day);
      return {
        sun: { color: new THREE.Color(0xfff1d8).lerp(dawn, low * 0.8).getHex(), intensity: mix(1.2, 15, day), at: [-1.5, 1.65, -0.35], aim: [0.15, -0.35, -1.35] },
        fill: { color: 0xffc98f, intensity: mix(0.75, 0.55, day), at: [0.72, 0.62, -0.35] },
        back: { color: day > 0.1 ? 0xd6e9ee : 0x6e93d0, intensity: mix(1.6, 7, day), at: [0.5, 1.5, -4.6] },
        sky: day > 0.1 ? 0xd7e8ee : 0x5673a6,
        ground: 0x4a4a2c,
        ambient: mix(0.12, 0.5, day),
        reflections: mix(0.055, 0.26, day),
      };
    },
    step(tick) {
      wind.value = tick.still ? 0 : tick.time;
      record.visible = tick.still || tick.time % 1.6 < 1.1;
      const low = 1 - smooth(0.2, 0.9, tick.day);
      skyTop.value.copy(night).lerp(noon, tick.day * 0.42);
      skyLow.value.copy(night).multiplyScalar(1.5).lerp(c.copy(noon).lerp(dawn, low), tick.day * 0.62);
      call(tick.selected, tick.still);
      residents.forEach((r) => live(r, tick));
      if (!tick.still)
        litterMates.forEach((m, i) => m.scale.setScalar(m.userData.size * (1 + 0.05 * Math.sin(tick.time * 2.6 + i))));
    },
    dispose() {
      release(group);
      releaseBirds();
    },
  };
}
