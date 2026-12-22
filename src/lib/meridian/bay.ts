// One observation bay at true scale (metres): hull surround, glass and a room.
// It has its own camera, matched to the ship's, so rooms get real shadows.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bake, merged, noiseField, release, Scatter, seeded, sheet, smooth, texture, tint } from "./kit";
import type { Lamp, Room, Tick } from "./room";

export const windowWidth = 1.32;
export const windowHeight = 0.75;

function rounded(w: number, h: number, r: number, path: THREE.Path = new THREE.Shape()) {
  const x = -w / 2,
    y = -h / 2;
  path.moveTo(x + r, y).lineTo(x + w - r, y);
  path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}
function ring(w: number, h: number, r: number, holeW: number, holeH: number, holeR: number, depth: number, bevel: number) {
  const shape = rounded(w, h, r) as THREE.Shape;
  shape.holes.push(rounded(holeW, holeH, holeR, new THREE.Path()));
  return new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: 10, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, bevelOffset: -bevel,
  });
}

function hullTextures() {
  const n = noiseField(77);
  const wear = (u: number, v: number) => n(u * 64, v * 64) * 0.5 + n(u * 192, v * 192) * 0.3 + n(u * 16, v * 16) * 0.4;
  const scratches = sheet(1024, 1024);
  scratches.fillStyle = "#000";
  scratches.fillRect(0, 0, 1024, 1024);
  const r = seeded(9);
  for (let i = 0; i < 420; i++) {
    const x = r() * 1024, y = r() * 1024, a = r() * 6.28, l = 6 + r() ** 4 * 130;
    scratches.strokeStyle = "rgba(255,255,255," + (0.1 + r() * 0.35) + ")";
    scratches.lineWidth = 0.4 + r() * 0.8;
    scratches.beginPath();
    scratches.moveTo(x, y);
    scratches.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    scratches.stroke();
  }
  const marks = scratches.getImageData(0, 0, 1024, 1024).data;
  const at = (u: number, v: number) => marks[4 * (Math.floor(v * 1024) * 1024 + Math.floor(u * 1024))] / 255;
  return {
    map: bake(1024, 1024, (u, v) => {
      // Long thin stains run down from the seams.
      const streak = smooth(0.74, 1, n(u * 128, v * 3)) * smooth(0.35, 0.8, n(u * 8, v * 8));
      return 196 + 34 * wear(u, v) - 60 * streak + 40 * at(u, v);
    }),
    roughnessMap: bake(1024, 1024, (u, v) => 120 + 105 * wear(u, v) - 60 * at(u, v), false),
  };
}

function stencil(lines: [string, number, number, number, string?][], w: number, h: number) {
  const ctx = sheet(w, h);
  ctx.textBaseline = "top";
  for (const [text, x, y, size, colour] of lines) {
    ctx.fillStyle = colour ?? "rgba(226,222,208,.82)";
    ctx.font = `600 ${size}px "JetBrains Mono", monospace`;
    ctx.fillText(text, x, y);
  }
  // Chip the paint so it sits in the surface.
  const r = seeded(w + lines.length);
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 260; i++) ctx.fillRect(r() * w, r() * h, r() * 4, r() * 3);
  return texture(ctx);
}

/** Neutral studio reflections, shared by the ship and its rooms. */
export function studioLight(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer),
    studio = new RoomEnvironment();
  const target = pmrem.fromScene(studio, 0.04);
  studio.dispose();
  pmrem.dispose();
  return target;
}

export function createBay(environment: THREE.Texture) {
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
  scene.environment = environment;
  scene.environmentIntensity = 0.26;

  // Rooms are larger than their windows, so they are only drawn through one.
  const opening = new THREE.Mesh(
    new THREE.PlaneGeometry(windowWidth + 0.04, windowHeight + 0.04).translate(0, 0, 0.02),
    new THREE.MeshBasicMaterial({
      colorWrite: false, depthWrite: false, depthTest: false,
      stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp,
    }),
  );
  opening.renderOrder = -10;
  scene.add(opening);
  const throughWindow = (root: THREE.Object3D) =>
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments)) return;
      const material = o.material as THREE.Material;
      if (material.stencilWrite) return;
      material.stencilWrite = true;
      material.stencilRef = 1;
      material.stencilFunc = THREE.EqualStencilFunc;
    });

  const outside = new THREE.Group();
  scene.add(outside);
  const { map, roughnessMap } = hullTextures();
  for (const t of [map, roughnessMap]) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughnessMap, bumpMap: map, bumpScale: 0.22, metalness: 0.62, roughness: 0.84 });
  const planar = (g: THREE.BufferGeometry) => {
    const p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.62 + p.getZ(i) * 0.4, p.getY(i) * 0.62 + p.getZ(i) * 0.4);
    return g;
  };
  const cast = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    outside.add(mesh);
    return mesh;
  };

  const r = seeded(52),
    plates: THREE.BufferGeometry[] = [];
  const base = rounded(6.4, 4, 0.02) as THREE.Shape;
  base.holes.push(rounded(1.5, 0.93, 0.05, new THREE.Path()));
  plates.push(tint(planar(new THREE.ExtrudeGeometry(base, { depth: 0.02, bevelEnabled: false }).translate(0, 0, -0.1)), 0x12151a));
  const greys = [0x33383f, 0x454b52, 0x2a2f36, 0x5d615f, 0x3b4148];
  const xs = [-3.2, -2.55, -1.75, -0.97, -0.33, 0.33, 0.97, 1.75, 2.55, 3.2],
    ys = [-2, -1.32, -0.68, 0, 0.68, 1.32, 2];
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++) {
      const inner = i > 2 && i < 6 && j > 1 && j < 4;
      if (inner) continue;
      const w = xs[i + 1] - xs[i],
        h = ys[j + 1] - ys[j],
        split = r() < 0.36;
      for (const s of split ? [-1, 1] : [0]) {
        const depth = 0.05 + r() * 0.035,
          pw = split ? w / 2 : w;
        const g = new RoundedBoxGeometry(pw - 0.014, h - 0.014, depth, 2, 0.008);
        g.translate((xs[i] + xs[i + 1]) / 2 + (s * w) / 4, (ys[j] + ys[j + 1]) / 2, -0.08 + depth / 2);
        const colour = new THREE.Color(greys[Math.floor(r() * greys.length)]);

        plates.push(tint(planar(g), colour));
      }
    }
  for (const x of [-0.99, 0.99]) for (const y of [-1, 1])
    plates.push(tint(planar(new RoundedBoxGeometry(0.035, 0.36, 0.03, 2, 0.006).translate(x * 0.99 - Math.sign(x) * 0.075, y * 0.36, 0.018)), 0xa8481f));
  plates.push(tint(planar(ring(1.9, 1.32, 0.12, 1.47, 0.9, 0.12, 0.07, 0.014).translate(0, 0, -0.06)), 0x4d5258));
  plates.push(tint(planar(ring(1.5, 0.93, 0.13, windowWidth + 0.05, windowHeight + 0.05, 0.09, 0.075, 0.012).translate(0, 0, -0.03)), 0x7e8080));
  // Deep reveal behind the glass, so the opening has wall thickness.
  plates.push(tint(planar(ring(1.52, 0.95, 0.1, windowWidth, windowHeight, 0.08, 0.2, 0).translate(0, 0, -0.25)), 0x24282d));
  cast(merged(plates), paint);
  cast(
    ring(windowWidth + 0.052, windowHeight + 0.052, 0.09, windowWidth - 0.012, windowHeight - 0.012, 0.075, 0.028, 0.006),
    new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.62 }),
  );

  const bolts = new Scatter(),
    steel = new THREE.Color(0x8a8c88),
    forward = new THREE.Vector3(0, 0, 1);
  const bolt = (x: number, y: number, z: number, size: number) => bolts.add(new THREE.Vector3(x, y, z), forward, size, r() * 3, steel);
  for (let i = 0; i <= 14; i++) for (const s of [-1, 1]) bolt(-0.82 + i * 0.117, s * 0.565, 0.027, 0.013);
  for (let i = 0; i <= 7; i++) for (const s of [-1, 1]) bolt(s * 0.852, -0.41 + i * 0.117, 0.027, 0.013);
  for (let i = 1; i < xs.length - 1; i++)
    for (const y of ys.slice(1, -1)) {
      if (Math.abs(xs[i]) < 0.98 && Math.abs(y) < 0.69) continue;
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) bolt(xs[i] + a * 0.045, y + b * 0.045, -0.018, 0.0085);
    }
  outside.add(bolts.build(new THREE.CylinderGeometry(1, 1.08, 0.9, 6), new THREE.MeshStandardMaterial({ metalness: 0.85, roughness: 0.38 })));

  // Handrails, a service conduit and two hooded lamps over the frame.
  const rail: THREE.BufferGeometry[] = [];
  const pipe = (points: [number, number, number][], radius: number, colour: number) =>
    rail.push(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)), false, "catmullrom", 0.12), 48, radius, 10), colour));
  for (const s of [1]) pipe([[s * 1.12, -0.5, -0.02], [s * 1.12, -0.46, 0.1], [s * 1.12, 0.46, 0.1], [s * 1.12, 0.5, -0.02]], 0.014, 0xc29a3a);
  pipe([[-3.2, -0.92, 0.02], [-1.3, -0.92, 0.02], [-1.1, -0.84, 0.02], [1.1, -0.84, 0.02], [1.3, -0.92, 0.02], [3.2, -0.92, 0.02]], 0.022, 0x33383d);
  pipe([[-3.2, -0.98, 0.01], [-1.27, -0.98, 0.01], [-1.07, -0.9, 0.01], [1.07, -0.9, 0.01], [1.27, -0.98, 0.01], [3.2, -0.98, 0.01]], 0.014, 0x8b8c84);
  for (const s of [-1, 1]) {
    const hood = new THREE.CylinderGeometry(0.035, 0.055, 0.2, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-0.5);
    rail.push(tint(hood.translate(s * 0.46, 0.78, 0.09), 0x2c3035));
  }
  cast(merged(rail), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.42, side: THREE.DoubleSide }));
  const glow = new THREE.MeshBasicMaterial({ color: 0xffdfae });
  const lamps = [-1, 1].map((s) => {
    const strip = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.012, 0.022, 2, 0.005), glow);
    strip.position.set(s * 0.46, 0.752, 0.085);
    outside.add(strip);
    const light = new THREE.PointLight(0xffd9a4, 0.34, 1.7, 1.7);
    light.position.set(s * 0.46, 0.7, 0.17);
    outside.add(light);
    return light;
  });

  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.155),
    new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  label.position.set(-0.6, -0.515, 0.0255);
  label.scale.setScalar(0.52);
  outside.add(label);
  const small = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.25),
    new THREE.MeshStandardMaterial({
      transparent: true, depthWrite: false, roughness: 0.9,
      map: stencil([["OBSERVATION PORT", 8, 10, 40], ["1320 x 750   LOAD 101 kPa", 8, 66, 26], ["DO NOT OBSTRUCT", 8, 108, 26, "rgba(226,120,64,.9)"]], 512, 256),
    }),
  );
  small.position.set(1.42, 0.44, 0.012);
  outside.add(small);

  // Glass: nearly clear, with a slanted studio reflection and edge thickness.
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(windowWidth, windowHeight),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { shift: { value: new THREE.Vector2() }, tint: { value: new THREE.Color(0xa9c8dc) } },
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform vec2 shift;uniform vec3 tint;
float band(float x,float a,float w){return smoothstep(a-w,a,x)*smoothstep(a+w*1.6,a,x);}
void main(){
  float d=v.x*1.32+v.y*.55-shift.x*1.7-shift.y*.4;
  float a=band(d,.42,.11)*.05+band(d,.66,.035)*.035+band(d,1.5,.16)*.028;
  a*=smoothstep(.0,.5,v.y);
  float edge=min(min(v.x,1.-v.x)*1.32,min(v.y,1.-v.y)*.75);
  a+=smoothstep(.022,.0,edge)*.075;
  gl_FragColor=vec4(tint*a,1.);}`,
    }),
  );
  pane.position.z = 0.012;
  outside.add(pane);

  // Every room shares one set of lights, so switching rooms never recompiles.
  const star = new THREE.DirectionalLight(0xfff0da, 2.6);
  star.position.set(-3.9, 3, 1.25);
  star.castShadow = true;
  star.shadow.mapSize.set(2048, 2048);
  Object.assign(star.shadow.camera, { left: -3.4, right: 3.4, top: 2.6, bottom: -2.6, near: 0.5, far: 11 });
  star.shadow.normalBias = 0.012;
  const sun = new THREE.SpotLight(0xffffff, 1, 7, 1.12, 0.75, 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.15;
  sun.shadow.camera.far = 6;
  sun.shadow.normalBias = 0.01;
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 3;
  const fill = new THREE.PointLight(0xffffff, 1, 4.5, 1.7),
    back = new THREE.PointLight(0xffffff, 1, 9, 1.4),
    sky = new THREE.HemisphereLight();
  scene.add(star, star.target, sun, sun.target, fill, back, sky);

  const aim = (light: THREE.PointLight | THREE.SpotLight, lamp: Lamp) => {
    light.color.set(lamp.color);
    light.intensity = lamp.intensity;
    light.position.set(...lamp.at);
    if (light instanceof THREE.SpotLight && lamp.aim) light.target.position.set(...lamp.aim);
  };

  // The dark box behind each room, so nothing beyond it shows through.
  const housing = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.2, 9).translate(0, 0.3, -4.76), new THREE.MeshStandardMaterial({ color: 0x171b1f, roughness: 0.9, side: THREE.BackSide }));
  housing.receiveShadow = true;
  throughWindow(housing);
  scene.add(housing);

  let room: Room | null = null;
  const inverse = new THREE.Quaternion(),
    point = new THREE.Vector3();
  const names = new Map<Room, THREE.Texture>();
  return {
    scene,
    camera,
    get room() {
      return room;
    },
    show(next: Room, deck: number) {
      if (room === next) return;
      room?.group.removeFromParent();
      room = next;
      scene.add(next.group);
      let title = names.get(next);
      if (!title) {
        title = stencil([["0" + deck, 4, 8, 104, "rgba(212,118,62,.95)"], [next.title.toUpperCase(), 154, 14, 54], ["MERIDIAN  DECK " + deck, 156, 78, 26]], 640, 160);
        names.set(next, title);
      }
      label.material.map = title;
      label.material.needsUpdate = true;
    },
    /** Place this camera where the ship's camera is, measured in metres. */
    follow(ship: THREE.PerspectiveCamera, model: THREE.Object3D, port: THREE.Vector3, metres: number) {
      inverse.copy(model.quaternion).invert();
      camera.position.copy(ship.position).applyQuaternion(inverse).sub(port).multiplyScalar(metres);
      camera.quaternion.copy(inverse).multiply(ship.quaternion);
      camera.aspect = ship.aspect;
      camera.view = ship.view;
      const distance = camera.position.z;
      camera.near = Math.max(0.2, distance * 0.35);
      camera.far = distance + 11;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      pane.material.uniforms.shift.value.set(camera.position.x / distance, camera.position.y / distance);
    },
    step(tick: Tick, starlight: THREE.Color) {
      if (!room) return;
      const mood = room.mood(tick.day);
      aim(sun, mood.sun);
      aim(fill, mood.fill);
      aim(back, mood.back);
      sky.color.set(mood.sky);
      sky.groundColor.set(mood.ground);
      sky.intensity = mood.ambient;
      scene.environmentIntensity = mood.reflections ?? 0.26;
      star.color.copy(starlight);
      for (const lamp of lamps) lamp.intensity = 0.34 - 0.1 * tick.day;
      room.step(tick);
      throughWindow(room.group);
    },
    /** Nearest exhibit under a point given in normalised device coordinates. */
    pick(x: number, y: number): string | null {
      if (!room) return null;
      let best: string | null = null,
        nearest = 1;
      for (const exhibit of room.exhibits()) {
        const at = exhibit.at(),
          depth = camera.position.distanceTo(at);
        point.copy(at).project(camera);
        const reach = Math.max(0.05, exhibit.radius / (depth * Math.tan((camera.fov * Math.PI) / 360)));
        const d = Math.hypot((point.x - x) * camera.aspect, point.y - y) / reach;
        if (d < nearest) {
          nearest = d;
          best = exhibit.id;
        }
      }
      return best;
    },
    anchor(id: string): THREE.Vector3 | null {
      let best: THREE.Vector3 | null = null;
      for (const exhibit of room?.exhibits() ?? []) {
        if (exhibit.id !== id) continue;
        const at = exhibit.at();
        // Follow the sight line back to the glass: is this one in view?
        point.copy(at).lerp(camera.position, -at.z / (camera.position.z - at.z));
        if (Math.abs(point.x) > windowWidth / 2 || Math.abs(point.y) > windowHeight / 2) continue;
        if (!best || at.z > best.z) best = at.setY(at.y + exhibit.radius);
      }
      return best && best.project(camera);
    },
    dispose() {
      room?.group.removeFromParent();
      for (const title of names.values()) title.dispose();
      star.shadow.map?.dispose();
      sun.shadow.map?.dispose();
      release(scene);
    },
  };
}
