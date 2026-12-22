import * as THREE from "three";
import { catalogue, type Kind } from "./events";

// Things that pass the ship. They live in the ship's own scene, so they are lit by
// the same star and can go behind or in front of the hull.

/** The exterior camera, held still while the visitor is inside a room. */
export type Vantage = {
  home: THREE.Vector3;
  distance: number;
  aspect: number;
  /** Tangent of half the vertical field of view. */
  tangent: number;
  narrow: boolean;
  bow: THREE.Vector3;
};
type Moment = { age: number; part: number; time: number; still: boolean; from: Vantage };
type Encounter = {
  group: THREE.Group;
  step: (m: Moment) => void;
  /** What the pointer can find. */
  focus?: THREE.Object3D[];
  /** Extra light on the ship, 0 to 1. */
  flash?: number;
};
const perMetre = 1 / 24.73;
/** A supernova climbs for three seconds, then fades slowly. */
export const novaLight = (age: number) => (age < 3 ? 0.05 + 0.95 * (age / 3) ** 5 : Math.exp(-(age - 3) * 0.24));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ramp = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);
/** A point on the page (-1 to 1 each way) at a depth in view distances. */
function onPage(from: Vantage, x: number, y: number, depth: number, out = V()) {
  const d = from.distance * depth;
  return out.set(from.home.x + x * d * from.tangent * from.aspect, from.home.y + y * d * from.tangent, from.home.z - d);
}
const pageHeight = (from: Vantage, depth: number) => 2 * from.distance * depth * from.tangent;

function halo() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d")!,
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.12, "rgba(255,255,255,.62)");
  g.addColorStop(0.4, "rgba(255,255,255,.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
/** Pits and dust, enough to stop broken faces looking polished. */
function grit() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#b4b4b4";
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const shade = Math.random() < 0.55 ? 60 : 225,
      size = 0.6 + 9 * Math.random() ** 7;
    c.fillStyle = `rgba(${shade},${shade},${shade},${0.05 + Math.random() * 0.17})`;
    c.beginPath();
    c.arc(Math.random() * 256, Math.random() * 256, size, 0, 7);
    c.fill();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}
function boulder(seed: number) {
  // Cut a sphere with a handful of random planes, which is how rock breaks.
  const g = new THREE.IcosahedronGeometry(1, 4),
    p = g.attributes.position,
    v = V();
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cuts = Array.from({ length: 15 }, () => ({ n: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), d: 0.6 + r() * 0.3 }));
  const stretch = V(1, 0.62 + r() * 0.3, 0.7 + r() * 0.3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const { n, d } of cuts) {
      const over = v.dot(n) - d;
      if (over > 0) v.addScaledVector(n, -over * 0.93);
    }
    v.multiplyScalar(1 + 0.025 * Math.sin(v.x * 13 + seed) * Math.sin(v.y * 17) * Math.sin(v.z * 15));
    v.multiply(stretch);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function createEncounters(scene: THREE.Scene, traffic: () => Promise<THREE.Object3D>) {
  const map = halo(),
    random = Math.random;
  let surface: THREE.Texture | undefined,
    boulders: THREE.BufferGeometry[] | undefined,
    current: { kind: Kind; made: Encounter } | undefined,
    models: THREE.Object3D | undefined,
    fetching: Promise<void> | undefined;

  const glow = (color: number, size: number, opacity = 1) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    sprite.scale.setScalar(size);
    return sprite;
  };
  function model(name: string): THREE.Object3D {
    const holder = new THREE.Group(),
      found = models?.getObjectByName(name);
    if (found) holder.add(found.clone());
    return holder;
  }
  const rocks = () => (boulders ??= [3, 71, 409].map(boulder));
  const stone = () => {
    surface ??= grit();
    return new THREE.MeshStandardMaterial({ map: surface, bumpMap: surface, bumpScale: 2.4, roughness: 0.95, metalness: 0.05 });
  };

  /** A hauler under power, seen from anywhere. */
  function hauler() {
    const ship = model("Hauler");
    ship.scale.setScalar(perMetre);
    const jets: THREE.Sprite[] = [];
    for (const [y, z] of [[-4, -4], [4, -4], [4, 4], [-4, 4]]) {
      const jet = glow(0x9fd0ff, 22);
      jet.position.set(-98, y, z);
      jets.push(jet);
      ship.add(jet);
    }
    const trail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 7, 130, 20, 1, true).rotateZ(Math.PI / 2).translate(-161, 0, 0),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { power: { value: 1 } },
        vertexShader: "varying float along;varying vec3 n,e;void main(){along=clamp((-96.-position.x)/130.,0.,1.);vec4 m=modelViewMatrix*vec4(position,1.);e=normalize(-m.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*m;}",
        fragmentShader: "uniform float power;varying float along;varying vec3 n,e;void main(){float a=pow(abs(dot(normalize(n),normalize(e))),1.6)*pow(1.-along,2.2)*.55*power;gl_FragColor=vec4(mix(vec3(.45,.72,1.),vec3(1.),pow(1.-along,8.)),a);}",
      }),
    );
    ship.add(trail);
    return {
      ship,
      power(k: number, time: number) {
        jets.forEach((jet, i) => {
          jet.material.opacity = k * (0.82 + 0.1 * Math.sin(time * 23 + i * 2));
          jet.visible = k > 0.01;
        });
        trail.material.uniforms.power.value = k;
        trail.visible = k > 0.01;
      },
    };
  }
  const bowward = V(1, 0, 0),
    a = V(),
    b = V();
  const point = (o: THREE.Object3D, way: THREE.Vector3) => o.quaternion.setFromUnitVectors(bowward, way.normalize());

  const makers: Partial<Record<Kind, (from: Vantage) => Encounter>> = {
    rocks(from) {
      const group = new THREE.Group(),
        flow = from.bow.clone().negate(),
        across = V(0, 1, 0).cross(flow).normalize(),
        up = flow.clone().cross(across),
        spread = from.distance;
      const each = from.narrow ? 65 : 80,
        list: { mesh: THREE.InstancedMesh; i: number; at: THREE.Vector3; size: number; axis: THREE.Vector3; rate: number }[] = [];
      const colour = new THREE.Color();
      for (const g of rocks()) {
        const mesh = new THREE.InstancedMesh(g, stone(), each);
        mesh.frustumCulled = false;
        for (let i = 0; i < each; i++) {
          const size = 0.09 + 1.9 * random() ** 5;
          // Keep a clear lane for the ship; the rest is anybody's.
          const angle = random() * Math.PI * 2,
            reach = 5.5 + size * 2 + spread * 0.75 * random() ** 0.8;
          const at = flow.clone().multiplyScalar((random() - 0.5) * spread * 1.5)
            .addScaledVector(across, Math.cos(angle) * reach * 1.3)
            .addScaledVector(up, Math.sin(angle) * reach * 0.8);
          list.push({ mesh, i, at, size, axis: V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), rate: (random() - 0.5) * 0.9 / (0.6 + size) });
          mesh.setColorAt(i, colour.setHSL(0.06 + random() * 0.05, 0.06 + random() * 0.14, 0.32 + random() * 0.26));
        }
        group.add(mesh);
      }
      const o = new THREE.Object3D();
      return {
        group,
        focus: [],
        step({ part, age }) {
          const shift = (part - 0.5) * spread * 4.2;
          for (const k of list) {
            // Nearer ones are not faster: the eye sees that by itself.
            o.position.copy(k.at).addScaledVector(flow, shift);
            const close = from.home.z - o.position.z;
            o.scale.setScalar(k.size * ramp(close, 7, 16));
            o.quaternion.setFromAxisAngle(k.axis, age * k.rate + k.size * 9);
            o.updateMatrix();
            k.mesh.setMatrixAt(k.i, o.matrix);
          }
          for (const m of group.children) (m as THREE.InstancedMesh).instanceMatrix.needsUpdate = true;
        },
      };
    },
    comet(from) {
      const group = new THREE.Group(),
        head = new THREE.Group(),
        scale = pageHeight(from, 2.6);
      const coma = glow(0xa9e2ff, scale * 0.13, 0.7),
        inner = glow(0xffffff, scale * 0.045);
      head.add(coma, inner);
      // One sheet carries both tails: a straight blue one of gas, a curved pale one of dust.
      const tails = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide,
        uniforms: { clock: { value: 0 }, strength: { value: 1 } },
        vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `
varying vec2 p;uniform float clock,strength;
float h(vec2 q){q=fract(q*vec2(123.34,345.45));q+=dot(q,q+34.3);return fract(q.x*q.y);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  float k=p.x,y=(p.y-.5)*2.,fade=pow(1.-k,1.5)*smoothstep(0.,.012,k);
  float gy=y+.012*sin(k*17.-clock*1.4)*k*5.,gw=.03+.17*k;
  float threads=.35+.65*n(vec2(gy/gw*5.+n(vec2(k*7.-clock*.5,2.))*1.6,k*5.-clock*.9));
  float gas=exp(-pow(gy/gw,2.)*1.8)*threads*fade;
  float dy=y-(.62*k*k+.03*k),dw=.035+.3*k;
  float grain=.62+.38*n(vec2(dy/dw*9.,k*9.-clock*.22))+.35*(n(vec2(k*190.-clock*1.2,dy*150.))-.5);
  float dust=exp(-pow(dy/dw,2.)*(dy>0.?2.:4.))*grain*pow(1.-k,1.9)*smoothstep(0.,.02,k);
  vec3 c=vec3(.34,.66,1.)*gas*1.25+vec3(1.,.87,.68)*dust*.95;
  c+=vec3(.75,.92,1.)*exp(-k*26.)*exp(-pow(y/.05,2.))*.8;
  c*=strength*smoothstep(1.,.8,abs(y));c=1.-exp(-c*1.2);
  gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));
}`,
      });
      const length = scale * (from.narrow ? 0.5 : 1.05),
        tail = new THREE.Mesh(new THREE.PlaneGeometry(length, length * 0.5).translate(length / 2, 0, 0), tails);
      tail.rotation.z = 2.93;
      tail.scale.y = -1;
      head.add(tail);
      group.add(head);
      return {
        group,
        focus: [inner],
        step({ part, time }) {
          onPage(from, 1.2 - part * 1.5, (from.narrow ? 0.3 : 0.5) + part * 0.3, 2.6, head.position);
          const k = Math.min(1, part * 7, (1 - part) * 7);
          tails.uniforms.clock.value = time;
          tails.uniforms.strength.value = k;
          coma.material.opacity = 0.7 * k;
          inner.material.opacity = k;
        },
      };
    },
    convoy(from) {
      const group = new THREE.Group(),
        ships = [0, 1, 2].map(hauler);
      ships.forEach(({ ship }) => {
        ship.scale.multiplyScalar(from.narrow ? 2.1 : 1.5);
        group.add(ship);
      });
      return {
        group,
        focus: ships.map((s) => s.ship),
        step({ part, time }) {
          ships.forEach(({ ship, power }, i) => {
            const p = part * 1.3 - [0, 0.13, 0.2][i],
              lift = [0, 0.2, -0.12][i] - (from.narrow ? 0.28 : 0);
            onPage(from, -1.5, 0.1 + lift, 0.95 + i * 0.12, a);
            onPage(from, 1.5, 0.92 + lift, 2 + i * 0.2, b);
            ship.position.lerpVectors(a, b, p);
            point(ship, b.sub(a));
            ship.rotateX(0.5 + i);
            power(1, time + i);
          });
        },
      };
    },
    arrival(from) {
      const group = new THREE.Group(),
        { ship, power } = hauler(),
        flash = glow(0xcfe6ff, 1),
        streak = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.02, 1, 8, 1, true).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xa9d2ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      const way = V(-0.86, 0.14, 0.5).normalize(),
        stopAt = onPage(from, from.narrow ? -0.1 : 0.02, from.narrow ? 0.3 : 0.62, 1.12);
      group.add(ship, flash, streak);
      const encounter: Encounter = {
        group,
        focus: [ship],
        step({ age, time }) {
          const outAt = 28,
            going = age - outAt;
          // Out of warp, coast to a near stop, look around, go.
          const coast = 9 * (1 - Math.exp(-Math.max(0, age - 0.7) * 0.42));
          ship.position.copy(stopAt).addScaledVector(way, coast - 9 + age * 0.06);
          if (going > 0) ship.position.addScaledVector(way, 420 * Math.min(1, going / 0.9) ** 4);
          point(ship, a.copy(way));
          ship.rotateX(0.6);
          ship.visible = age > 0.7 && going < 0.9;
          power(Math.max(0.12, Math.exp(-Math.max(0, age - 0.7) * 0.5), ramp(age, outAt - 5, outAt)), time);
          const pop = Math.max(age < 0.6 ? 0 : Math.exp(-(age - 0.6) * 2.6), going > 0 ? Math.exp(-going * 3) * Math.min(1, going * 8) : 0);
          flash.position.copy(stopAt).addScaledVector(way, going > 0 ? 2 : -9);
          flash.scale.setScalar(4 + 26 * pop);
          flash.material.opacity = pop;
          const line = age < 0.95 ? age / 0.7 : 0;
          streak.visible = line > 0 || (going > 0 && going < 1.2);
          point(streak, a.copy(way));
          const length = line ? 130 : 130 * Math.min(1, going * 2);
          streak.scale.set(length, 1, 1);
          streak.position.copy(stopAt).addScaledVector(way, line ? -9 - length * (1 - Math.min(1, line)) - length / 2 : length / 2);
          streak.material.opacity = line ? Math.min(1, line * 2) * (1 - ramp(age, 0.7, 0.95)) : 1 - ramp(going, 0.5, 1.2);
          encounter.flash = pop * 0.35;
        },
      };
      return encounter;
    },
    probe(from) {
      const group = new THREE.Group(),
        craft = model("Probe"),
        depth = 0.34;
      craft.scale.setScalar((pageHeight(from, depth) * (from.narrow ? 0.065 : 0.1)) / 3.7);
      group.add(craft);
      return {
        group,
        focus: [craft],
        step({ part, age }) {
          onPage(from, 1.25 - part * 1.85, 0.12 + part * 0.86, depth, craft.position);
          craft.rotation.set(0.5 + age * 0.055, 2.6 + age * 0.045, 0.35 + age * 0.02);
        },
      };
    },
    derelict(from) {
      const group = new THREE.Group(),
        wreck = model("Derelict"),
        depth = 0.86,
        beacon = glow(0xffb45e, 34);
      const size = (pageHeight(from, depth) * (from.narrow ? 0.2 : 0.27)) / 125;
      wreck.scale.setScalar(size);
      beacon.position.set(-60, 0, 10.5);
      wreck.add(beacon);
      const scraps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.5 }), 70),
        o = new THREE.Object3D(),
        colour = new THREE.Color();
      const bits = Array.from({ length: 70 }, (_, i) => {
        scraps.setColorAt(i, colour.set([0x868888, 0xa04a22, 0x41576b, 0xc9c6ba][i % 4]).multiplyScalar(0.7));
        return { at: V(10 + random() * 75, (random() - 0.5) * 60, (random() - 0.5) * 60), way: V(random(), random() - 0.5, random() - 0.5), size: V(0.4 + random() * 4 * random(), 0.3 + random() * 2, 0.2 + random()), spin: random() * 1.4 };
      });
      scraps.frustumCulled = false;
      wreck.add(scraps);
      group.add(wreck);
      return {
        group,
        focus: [wreck],
        step({ part, age, time }) {
          onPage(from, 1.35 - part * 2, 0.66 + 0.1 * Math.sin(part * 3), depth, wreck.position);
          wreck.rotation.set(0.6 + age * 0.05, 0.5 + age * 0.021, -0.5 + age * 0.034);
          const beat = time % 2.4;
          beacon.material.opacity = beat < 0.5 ? Math.sin((beat / 0.5) * Math.PI) : 0;
          bits.forEach((k, i) => {
            o.position.copy(k.at).addScaledVector(k.way, age * 0.35);
            o.rotation.set(age * k.spin, i, age * k.spin * 0.6);
            o.scale.copy(k.size);
            o.updateMatrix();
            scraps.setMatrixAt(i, o.matrix);
          });
          scraps.instanceMatrix.needsUpdate = true;
        },
      };
    },
    supernova() {
      // The star itself is drawn with the worlds, behind them; this is its light.
      const encounter: Encounter = {
        group: new THREE.Group(),
        step({ age }) {
          encounter.flash = novaLight(age) ** 2;
        },
      };
      return encounter;
    },
    improbable(from) {
      const group = new THREE.Group(),
        whale = model("Whale"),
        bowl = model("Bowl"),
        depth = 0.62,
        tall = pageHeight(from, depth);
      whale.scale.setScalar((tall * (from.narrow ? 0.17 : 0.26)) / 15.5);
      bowl.scale.setScalar((tall * 0.045) / 2);
      group.add(whale, bowl);
      return {
        group,
        focus: [bowl, whale],
        step({ part, age }) {
          const x = from.narrow ? 0.05 : -0.12;
          onPage(from, x - part * 0.12, 1.35 - part * 2.9, depth, whale.position);
          whale.rotation.set(0.35 + Math.sin(age * 0.5) * 0.25, 0.35 + age * 0.09, -0.5 + Math.sin(age * 0.7) * 0.12);
          onPage(from, x + 0.2 + part * 0.06, 1.75 - part * 3.1, depth, bowl.position);
          bowl.rotation.set(age * 0.5, -0.6, 1.1 + age * 0.42);
        },
      };
    },
  };

  function clear() {
    if (!current) return;
    scene.remove(current.made.group);
    current.made.group.traverse((o) => {
      if (o instanceof THREE.Sprite) o.material.dispose();
      else if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        // Cloned craft and boulders share their geometry with the next visit.
        if (o.userData.shared || boulders?.includes(o.geometry)) {
          if (!o.userData.shared) o.material.dispose();
          return;
        }
        o.geometry.dispose();
        o.material.dispose();
      }
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    current = undefined;
  }
  const needsModels: Kind[] = ["convoy", "arrival", "probe", "derelict", "improbable"];
  const found = V(),
    edge = V();
  return {
    /** Fetch the craft ahead of need. The sky is complete without them. */
    fetch() {
      return (fetching ??= traffic().then(
        (root) => {
          root.traverse((o) => (o.userData.shared = true));
          models = root;
        },
        () => {},
      ));
    },
    ready: (kind: Kind) => !needsModels.includes(kind) || !!models,
    begin(kind: Kind, from: Vantage) {
      clear();
      const made = makers[kind]?.({ ...from, home: from.home.clone(), bow: from.bow.clone() });
      if (!made) return;
      current = { kind, made };
      scene.add(made.group);
    },
    step(age: number, time: number, still: boolean, from: Vantage) {
      current?.made.step({ age, part: age / catalogue[current.kind].seconds, time, still, from });
    },
    get flash() {
      return current?.made.flash ?? 0;
    },
    show(on: boolean) {
      if (current) current.made.group.visible = on;
    },
    /** Is something under this point, given in page coordinates of -1 to 1? */
    under(x: number, y: number, camera: THREE.Camera, aspect: number): { kind: Kind; index: number } | null {
      if (!current?.made.group.visible) return null;
      for (const [index, o] of (current.made.focus ?? []).entries()) {
        if (!o.visible) continue;
        o.getWorldPosition(found);
        edge.copy(found).project(camera);
        if (edge.z < 1 && Math.hypot((edge.x - x) * aspect, edge.y - y) < 0.1) return { kind: current.kind, index };
      }
      return null;
    },
    end: clear,
    dispose() {
      clear();
      map.dispose();
      surface?.dispose();
      boulders?.forEach((g) => g.dispose());
      models?.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) m.dispose();
        }
      });
    },
  };
}
