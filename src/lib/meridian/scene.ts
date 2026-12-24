import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { voyage } from "./voyage";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { approach, framing } from "./camera";
import { daylight, seasonOf, type Season } from "./almanac";
import { createAviary } from "./aviary";
import { createBay, studioLight } from "./bay";
import type { Encode } from "../encode";
import { createGlasshouse } from "./glasshouse";
import { plateHull } from "./hull";
import { createLab } from "./lab";
import { createEncounters, type Vantage } from "./encounters";
import { catalogue, chooseEvent, firstGap, nextGap, type Kind } from "./events";
import type { Room } from "./room";
import { createWorlds } from "./worlds";
export type View = {
  mode: number;
  broad: boolean;
  paused: boolean;
  fluid: boolean;
  jumps: number;
  /** The bird or plant chosen in the current room. */
  selected: string | null;
};
export type Hooks = {
  consoleSize: (width: number, height: number) => void;
  error: () => void;
  loaded: () => void;
  destination: (name: string) => void;
  arrival: (deck: number) => void;
  /** Something is passing, or has gone. */
  event: (label: string | null) => void;
  visit: (deck: number) => void;
  select: (id: string) => void;
  whisper: (message: string) => void;
  /** Where to draw the label for a deck or selected exhibit, in page pixels. */
  tag: (text: string | null, x: number, y: number) => void;
  /** Ship time, which the terminal can override. */
  clock: () => Date;
};
const deckNames = ["Aviary", "Media lab", "Glasshouse"];
const metresPerUnit = 24.73;
export function mountScene(
  cv: HTMLCanvasElement,
  space: HTMLCanvasElement,
  url: string,
  hooks: Hooks,
) {
  const {
    consoleSize,
    error: onError,
    loaded: onLoaded,
    destination,
    arrival: onArrival,
    event: onEvent,
    visit,
  } = hooks;
  const c = cv.getContext("2d")!,
    pi = Math.PI,
    T = 2 * pi,
    S = Math.sin,
    C = Math.cos;
  let mode = 0,
    broad = true,
    stop = false,
    fluid = false,
    t = 0,
    last = 0,
    entered = 0,
    arrival = 0;
  let disposed = false,
    raf = 0,
    loaded = false,
    dirty = true;
  let seed = 73,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function surface(w: number, h: number) {
    let v = document.createElement("canvas");
    v.width = w;
    v.height = h;
    return v.getContext("2d")!;
  }
  function dot(x: number, y: number, k: number, col: string) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, k, 0, T);
    c.fill();
  }

  const renderer = new THREE.WebGLRenderer({
      canvas: space,
      alpha: true,
      antialias: true,
      stencil: true,
    }),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(32, 1, 0.001, 500);
  const model = new THREE.Group();
  scene.add(model);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.17;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const studio = studioLight(renderer),
    toShip = { value: new THREE.Matrix4() };
  scene.environment = studio.texture;
  scene.environmentIntensity = 0.11;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    url,
    (g) => {
      if (disposed) {
        release(g.scene);
        return;
      }
      plateHull(g.scene, toShip);
      model.add(g.scene);
      loaded = true;
      onLoaded();
      invalidate();
    },
    undefined,
    () => {
      if (!disposed) onError();
    },
  );

  const key = new THREE.DirectionalLight(0xffebcf, 4.4);
  key.position.set(-4, 6, 0.55);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb5d6ff, 3);
  rim.position.set(1, 3, -4);
  scene.add(rim, new THREE.HemisphereLight(0xc0d7ff, 0x65687b, 0.65));
  const stars = Array.from({ length: 2900 }, () => [r(), r(), r(), r()]),
    windows = [0, 3.53, 0.8, 6.26, 8.34],
    dust = surface(1600, 900);
  for (let j = 0; j < 15500; j++) {
    let x = r() * 1600,
      y = 500 - 220 * S(x / 840 - 1) + (r() + r() + r() - 1.5) * 230;
    dust.fillStyle = "rgba(230,208,176," + r() * 0.35 + ")";
    dust.fillRect(x, y, r() * 1.9, r() * 1.6);
  }
  function glow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    R: number,
    color: string,
  ) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
  }
  // Tint the hull with local starlight, leaving the cabin lighting neutral.
  const rimColors = [0xb5d6ff, 0x86cdff, 0xff916c, 0x81efea, 0x97ddff].map(
    (color) => new THREE.Color(color),
  );
  const keyColors = [0xffebcf, 0xffd1a1, 0xf0c0aa, 0xc9efff, 0xa3c5dc].map(
    (color) => new THREE.Color(color),
  );
  const route = voyage(
    url.slice(0, url.lastIndexOf("/models/")),
    destination,
    invalidate,
  );
  let jumps = 0;
  function sky(
    w: number,
    h: number,
    speed: number,
    distance: number,
    vpX: number,
    vpY: number,
    turn: number,
  ) {
    c.fillStyle = "#05070a";
    c.fillRect(0, 0, w, h);
    c.save();
    if (route.paint(c, w, h, t, distance)) {
      glow(c, w * 0.87, h * 0.53, w * (0.64 + 0.3 * surge), "#a1895f95");
      glow(c, w * 0.38, h * 0.7, w * 0.6, "#2a455944");
      c.save();
      c.globalCompositeOperation = "lighter";
      let sunX = w * (0.88 + 0.04 * S(t * 0.04)),
        sunY = h * 0.52;
      glow(c, sunX, sunY, w * (0.22 + 0.24 * surge), "#ffe3a650");
      glow(c, sunX, sunY, w * (0.074 + 0.13 * surge), "#fae1ab7a");
      c.save();
      c.translate(sunX, sunY);
      c.scale(1, 0.026);
      glow(c, 0, 0, w * (0.3 + 0.3 * surge), "#ffefc569");
      c.restore();
      c.drawImage(
        dust.canvas,
        -w * 0.1 + w * 0.08 * S(t * 0.03),
        h * 0.03 * C(t * 0.04),
        w * 1.2,
        h,
      );
      c.restore();
    }
    c.restore();
    c.save();
    c.globalCompositeOperation = "lighter";
    const flare = Math.max(speed * 0.6, turn * turn * 0.14);
    if (flare > 0.001)
      glow(
        c,
        vpX,
        vpY,
        w * (0.2 + 0.12 * speed),
        "rgba(118,183,255," + flare + ")",
      );
    for (let [a, b, f, k] of stars) {
      let v = 0.001 + f ** 10 * 0.034,
        x = ((((a - t * v) % 1) + 1) % 1) * w - lean.x * f * f * 9,
        y = ((b + t * v * 0.46) % 1) * h + lean.y * f * f * 6;
      if (speed > 0.001) {
        // The vanishing point follows the ship's live 3D bow axis.
        c.globalAlpha = 1;
        const dx = x - vpX,
          dy = y - vpY;
        const depth = (k + distance * (1.6 + f * 2)) % 1;
        const travel = depth * depth * 2.1;
        const length = speed * (0.028 + 0.24 * f) * travel;
        c.strokeStyle =
          "rgba(180,215,255," + speed * 0.76 * Math.sin(depth * Math.PI) + ")";
        c.lineWidth = 0.45 + f * 0.92;
        c.beginPath();
        c.moveTo(vpX + dx * travel, vpY + dy * travel);
        c.lineTo(
          vpX + dx * (travel + length),
          vpY + dy * (travel + length),
        );
        c.stroke();
      }
      c.globalAlpha = 1 - speed;
      // Real stars run from ember to blue-white.
      const heat = a * 97 % 1;
      c.fillStyle = (heat < 0.2 ? "rgba(255,196,150," : heat > 0.72 ? "rgba(186,212,255," : "rgba(247,238,222,") + (0.17 + 0.74 * k * k) + ")";
      let size = 0.29 + f * f * 0.98;
      c.fillRect(x, y, size + v * w * 0.032, size);
      if (k > 0.984 && f > 0.72) glow(c, x, y, 6, "#e7ecff72");
    }
    c.restore();
  }
  // Rooms are built the first time they are needed, then kept.
  let bay: ReturnType<typeof createBay> | undefined,
    aviary: ReturnType<typeof createAviary> | undefined,
    lab: ReturnType<typeof createLab> | undefined,
    glasshouse: Room | undefined;
  let flock: string[] = [],
    encoded: [HTMLCanvasElement, HTMLCanvasElement, Encode] | undefined,
    season: Season = seasonOf(hooks.clock());
  function roomFor(deck: number): Room {
    if (deck === 1) {
      if (!aviary) {
        aviary = createAviary();
        aviary.setFlock(flock);
      }
      return aviary;
    }
    if (deck === 2) {
      if (!lab) {
        lab = createLab();
        if (encoded) lab.setEncode(...encoded);
      }
      return lab;
    }
    return (glasshouse ??= createGlasshouse({ season }));
  }
  function prepare(deck: number) {
    if (disposed || deck < 1 || deck > 3) return;
    bay ??= createBay(studio.texture);
    bay.show(roomFor(deck), deck);
  }

  // Supply craft hold beside the module whose project has a new release.
  const tenders: { craft: THREE.Object3D; deck: number; age: number }[] = [];
  let tender: Promise<THREE.Object3D> | undefined;
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(4, 9, 1),
    new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 0.12, metalness: 0.4 }),
  );
  slab.visible = false;
  slab.position.set(-9, 5, -22);
  scene.add(slab);
  let slabSince = -99,
    rollSince = -99;
  const traffic = createEncounters(scene, () =>
    loader.loadAsync(url.replace("meridian.glb", "traffic.glb")).then((g) => g.scene),
  );
  const worlds = createWorlds(),
    lean = new THREE.Vector2(),
    vanish = new THREE.Vector2(),
    recent: Kind[] = [];
  let passing: Kind | null = null,
    start = 0,
    next = firstGap(Math.random),
    surge = 0,
    requests = 0,
    bent = -1;
  const vantage: Vantage = {
    home: new THREE.Vector3(), distance: 1, aspect: 1, tangent: 0.287, narrow: false, bow: new THREE.Vector3(1, 0, 0),
  };
  /** Start an event. Asked for while motion is paused, it appears part way through. */
  function begin(kind: Kind) {
    end();
    const request = ++requests;
    void traffic.fetch().then(() => {
      // A later request, or a warp, has replaced this one.
      if (disposed || request !== requests || !traffic.ready(kind)) return;
      passing = kind;
      recent.push(kind);
      start = stop ? t - catalogue[kind].seconds * 0.42 : t;
      traffic.begin(kind, vantage);
      onEvent(catalogue[kind].label);
      invalidate();
    });
  }
  function end() {
    requests++;
    next = t + nextGap(Math.random);
    if (!passing) return;
    passing = null;
    traffic.end();
    onEvent(null);
  }
  /** Decide what is out there, and return how much light it throws on the ship. */
  function patrol(exterior: boolean) {
    surge = 0;
    if (!passing) {
      if (exterior && t > next) {
        begin(chooseEvent(route.sector(), recent, Math.random));
      }
      return 0;
    }
    const age = t - start,
      part = age / catalogue[passing].seconds;
    if (part >= 1) {
      end();
      return 0;
    }
    if (passing === "flare") surge = Math.min(1, age / 2.5) * (1 - THREE.MathUtils.smoothstep(part, 0.25, 1)) * (0.9 + 0.1 * S(age * 3));
    traffic.step(age, t, stop, vantage);
    return Math.max(surge * 0.7, traffic.flash);
  }
  // Grains of dust stream past the hull, which is what makes the ship feel under way.
  const grains = new Float32Array(700 * 3).map(() => Math.random());
  const motes = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(grains, 3)),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { clock: { value: 0 }, span: { value: new THREE.Vector3(1, 1, 1) }, bow: { value: vantage.bow }, dot: { value: 1 }, strength: { value: 0 } },
      vertexShader: `
uniform float clock,dot,strength;uniform vec3 span,bow;varying float a;
void main(){
  vec3 q=fract(position-bow*clock*(.016+.012*position.y))-.5;
  vec4 m=viewMatrix*vec4(q*span,1.);
  gl_Position=projectionMatrix*m;
  vec3 e=smoothstep(.5,.38,abs(q));
  a=strength*e.x*e.y*e.z*(.25+.75*fract(position.x*91.));
  gl_PointSize=dot*clamp(span.x*.022/-m.z,.7,3.2);
}`,
      fragmentShader: "varying float a;void main(){gl_FragColor=vec4(.86,.92,1.,a*smoothstep(.5,.15,length(gl_PointCoord-.5)));}",
    }),
  );
  motes.frustumCulled = false;
  scene.add(motes);

  let generated = false;
  const cloud = surface(768, 432),
    pixels = cloud.createImageData(768, 432),
    field = Float32Array.from({ length: 65536 }, () => r());
  function noise(x: number, y: number) {
    let i = Math.floor(x),
      j = Math.floor(y),
      n = i + 256 * j,
      a = x - i,
      b = y - j;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    return (
      (field[n & 65535] * (1 - a) + field[(n + 1) & 65535] * a) * (1 - b) +
      (field[(n + 256) & 65535] * (1 - a) + field[(n + 257) & 65535] * a) * b
    );
  }
  function fb(x: number, y: number) {
    let sum = 0,
      m = 0.52;
    for (let i = 0; i < 7; i++) {
      sum += m * noise(x, y);
      let u = x;
      x = x * 1.72 - y * 1.12 + 31;
      y = u * 1.12 + y * 1.72;
      m *= 0.53;
    }
    return sum;
  }
  function generateCloud() {
    for (let y = 0; y < 432; y++)
      for (let x = 0; x < 768; x++) {
        let u = x / 150,
          v = y / 150,
          a = fb(u, v),
          b = fb(1.3 * u + a * 2, v + 2 * a),
          k = Math.exp(-((v + 0.36 * u - 2.2 + 0.83 * (a - 0.5)) ** 2) * 1.9),
          f = Math.max(0, b - 0.28) * k * 1.75;
        let ridge = Math.pow(Math.max(0, 1 - Math.abs(a - 0.56) * 5), 4) * k;
        pixels.data.set(
          [
            f * (55 + 166 * a) + ridge * 28,
            f * (210 - 68 * a) + ridge * 38,
            f * (268 - 122 * a) + ridge * 56,
            255,
          ],
          4 * (x + 768 * y),
        );
      }
    cloud.putImageData(pixels, 0, 0);
    generated = true;
  }
  function ionCloud(w: number, h: number) {
    const p = (t - start) / catalogue.nebula.seconds;
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.62 * Math.min(1, 4 * p, 4 * (1 - p));
    if (!generated) generateCloud();
    c.drawImage(cloud.canvas, -w * p * 0.64, -h * 0.17, w * 1.64, h * 1.38);
    c.globalAlpha *= 0.42;
    c.drawImage(cloud.canvas, -w * p * 0.94, -h * 0.42, w * 2, h * 1.6);
    c.restore();
  }
  const tideScene = new THREE.Scene(),
    tideCam = new THREE.Camera(),
    tide = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { clock: { value: 0 }, ratio: { value: 1 } },
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `
varying vec2 v;uniform float clock,ratio;
void main(){
vec2 p=(v-.5)*vec2(ratio,1.);float t=clock*.17;
vec2 q=p*4.;
for(int i=1;i<7;i++){float k=float(i);q+=.52/k*vec2(sin(k*q.y+t+cos(q.x+k)),cos(k*q.x-t+sin(q.y-k)));}
float f=sin(q.y*3.+cos(q.x*2.-t))+sin(q.x*2.4+t);
float l=pow(.5+.5*cos(f*3.5),14.);
vec3 a=mix(vec3(.007,.027,.053),vec3(.035,.34,.34),smoothstep(-1.8,1.8,f));
a+=vec3(.25,.56,.45)*l*.55+vec3(.24,.08,.27)*max(.0,-f*.55);
a*=.46+.62*v.y;
gl_FragColor=vec4(a,1.);}
`,
    });
  tideScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), tide));

  let wide = 1,
    W = 0,
    H = 0,
    aspect = 1,
    active = 0,
    z = 0,
    previous = -1;
  // Render the distant observation ports as tiny lights until the actual bay is visible.
  const marker = surface(64, 64);
  glow(marker, 32, 32, 32, "white");
  glow(marker, 32, 32, 18, "white");
  const map = new THREE.CanvasTexture(marker.canvas);
  const lights = windows.slice(1).map((x, j) => {
    const lamp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        color: [0xffdea9, 0x9ed8ff, 0xc9e6bd, 0x8bf3e3][j],
      }),
    );
    lamp.position.set(x, 0, j === 3 ? 1.619 : 1.646);
    model.add(lamp);
    return lamp;
  });
  const drive = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0x93c9ff,
    }),
  );
  drive.position.set(-9.59, 0, 0);
  drive.scale.set(3.7, 3.7, 1);
  model.add(drive);

  // 3D axial thrust plume anchored directly to the stern drive cluster (-X) so
  // the exhaust line stays strictly collinear with the thrusters at every attitude.
  const plumeGroup = new THREE.Group();
  plumeGroup.position.set(-9.52, 0, 0);
  model.add(plumeGroup);
  const plumeVertex = `
varying vec2 vUv;
varying vec3 vNormalView;
varying vec3 vViewPos;
varying vec3 vAxisView;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewPos = -mv.xyz;
  vNormalView = normalize(normalMatrix * normal);
  vAxisView = normalize((modelViewMatrix * vec4(-1.0, 0.0, 0.0, 0.0)).xyz);
  gl_Position = projectionMatrix * mv;
}`;
  const plumeFragment = `
uniform vec3 color;
uniform float opacity;
uniform float clock;
uniform float edgePower;
uniform float axialPower;
uniform float coreBoost;
varying vec2 vUv;
varying vec3 vNormalView;
varying vec3 vViewPos;
varying vec3 vAxisView;
void main() {
  vec3 viewDir = normalize(vViewPos);
  float sinTheta = max(0.2, length(cross(normalize(vAxisView), viewDir)));
  float facing = abs(dot(normalize(vNormalView), viewDir)) / sinTheta;
  float edge = pow(clamp(facing, 0.0, 1.0), edgePower);
  float axial = smoothstep(0.0, 0.045, vUv.y) * pow(1.0 - vUv.y, axialPower);
  float pulse = 0.95 + 0.05 * sin(clock * 11.0 - vUv.y * 16.0);
  float alpha = edge * axial * opacity * pulse;
  vec3 tint = mix(color, vec3(1.0), coreBoost * pow(1.0 - vUv.y, 2.8));
  gl_FragColor = vec4(tint, alpha);
}`;
  const plumeUniforms = {
    clock: { value: 0 },
    color: { value: new THREE.Color(0x9fd4ff) },
  };
  const plumeMaterials: Array<{
    material: THREE.ShaderMaterial;
    baseOpacity: number;
  }> = [];
  function addJet(
    radiusBase: number,
    radiusTip: number,
    length: number,
    baseOpacity: number,
    edgePower: number,
    axialPower: number,
    coreBoost: number,
    y = 0,
    z = 0,
  ) {
    const geo = new THREE.CylinderGeometry(
      radiusTip,
      radiusBase,
      length,
      20,
      1,
      true,
    );
    geo.translate(0, length / 2, 0);
    geo.rotateZ(pi / 2);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        color: plumeUniforms.color,
        clock: plumeUniforms.clock,
        opacity: { value: baseOpacity },
        edgePower: { value: edgePower },
        axialPower: { value: axialPower },
        coreBoost: { value: coreBoost },
      },
      vertexShader: plumeVertex,
      fragmentShader: plumeFragment,
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(0, y, z);
    plumeGroup.add(mesh);
    plumeMaterials.push({ material, baseOpacity });
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * pi) / 3;
    addJet(0.32, 0.06, 3.6, 0.58, 1.35, 1.85, 0.72, S(a) * 0.83, -C(a) * 0.83);
  }
  addJet(0.56, 0.05, 13.5, 0.62, 1.55, 2.0, 0.65);
  addJet(1.16, 0.22, 23.0, 0.34, 1.95, 2.25, 0.2);

  const center = new THREE.Vector3(),
    cruiseEuler = new THREE.Euler(),
    cruiseQuat = new THREE.Quaternion(),
    warpQuat = new THREE.Quaternion(),
    warpForward = new THREE.Vector3(),
    warpSide = new THREE.Vector3(),
    warpUp = new THREE.Vector3(),
    warpUpHint = new THREE.Vector3(-0.18, 0.96, 0.22).normalize(),
    warpBasis = new THREE.Matrix4(),
    liveForward = new THREE.Vector3(),
    plumeBlue = new THREE.Color(0x9fd4ff),
    plumeAmber = new THREE.Color(0xffb56b),
    plumeWarp = new THREE.Color(0xc8e8ff);
  const pointer = new THREE.Vector2(),
    still = new THREE.Vector2(),
    gaze = new THREE.Vector2(),
    port = new THREE.Vector3(),
    tagAt = new THREE.Vector3(),
    rollQuat = new THREE.Quaternion(),
    bow = new THREE.Vector3(1, 0, 0);
  let day = daylight(hooks.clock()),
    dayChecked = 0,
    selected: string | null = null,
    hovered = 0,
    frames = 0,
    tagged = "";
  function showTag(text: string | null, x = 0, y = 0) {
    const key = text ? text + "|" + x.toFixed(1) + "|" + y.toFixed(1) : "";
    if (key === tagged) return;
    tagged = key;
    hooks.tag(text, x, y);
  }
  function frame(now: number) {
    raf = 0;
    if (disposed || document.hidden) return;
    if (!stop) raf = requestAnimationFrame(frame);
    let dt = Math.min(0.08, (now - last) / 1000);
    if (!dirty && !active && !mode && !warping && dt < 0.015) return;
    dirty = false;
    last = now;
    if (!stop) t += dt;
    [active, z] = approach(active, z, mode, dt, stop);
    let w = cv.clientWidth,
      h = cv.clientHeight,
      { narrow: m, range: near } = framing(w, h, active === 4);
    if (!w || !h) return;
    if (W !== w || H !== h) {
      W = w;
      H = h;
      aspect = w / h;
      let d = Math.min(devicePixelRatio, m ? 1.25 : 1.65);
      cv.width = w * d;
      cv.height = h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      renderer.setPixelRatio(d);
      renderer.setSize(w, h, false);
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }
    frames++;
    if (now - dayChecked > 4000 || dirtyDay) {
      dayChecked = now;
      dirtyDay = false;
      day = daylight(hooks.clock());
    }
    gaze.lerp(pointer, stop ? 1 : Math.min(1, dt * 3.4));
    let u = z * z * (3 - 2 * z);
    wide += ((broad ? 1 : 0) - wide) * (stop ? 1 : Math.min(1, dt * 4));
    let speed = 0,
      distance = 0,
      turn = 0;
    if (fluid) {
      warping = false;
      key.intensity = 4.4;
    } else {
      ({ speed, distance, turn } = route.step(
        dt,
        stop,
        !mode && !z && !passing,
      ));
      warping = speed > 0 || turn > 0;
      const region = route.sector(),
        nextRegion = (region + 1) % rimColors.length;
      rim.color.copy(rimColors[region]).lerp(rimColors[nextRegion], distance);
      key.color.copy(keyColors[region]).lerp(keyColors[nextRegion], distance);
      key.intensity =
        4.4 -
        2.4 * (region === 4 ? 1 - distance : nextRegion === 4 ? distance : 0);
    }

    // Orient the ship before painting the sky so the warp vanishing point matches
    // the exact 3D heading of the bow and thrusters at every frame.
    let terminal = active === 4;
    cruiseEuler.set(
      0.22 * (1 - u) + 0.09,
      0.44 * (1 - u) + 0.06 + 0.045 * S(t * 0.17),
      (0.26 + 0.04 * S(t * 0.11)) * (1 - u) + 0.025,
    );
    if (terminal)
      cruiseEuler.set(
        cruiseEuler.x * (1 - u),
        cruiseEuler.y * (1 - u),
        cruiseEuler.z * (1 - u),
      );
    cruiseQuat.setFromEuler(cruiseEuler);
    const tanHalfFov = Math.tan((cam.fov * pi) / 360);
    const vpU = m ? 0.82 : 0.88,
      vpV = m ? 0.25 : 0.34;
    warpForward
      .set((vpU * 2 - 1) * tanHalfFov * aspect, (1 - vpV * 2) * tanHalfFov, -1)
      .normalize();
    warpSide.crossVectors(warpForward, warpUpHint).normalize();
    warpUp.crossVectors(warpSide, warpForward).normalize();
    warpBasis.makeBasis(warpForward, warpUp, warpSide);
    warpQuat.setFromRotationMatrix(warpBasis);
    const align = turn * (1 - u);
    model.quaternion.copy(cruiseQuat).slerp(warpQuat, align);

    liveForward.set(1, 0, 0).applyQuaternion(model.quaternion);
    const vz = Math.max(0.25, -liveForward.z);
    const vpX =
      speed > 0.001
        ? w * (0.5 + liveForward.x / vz / (2 * tanHalfFov * aspect))
        : w * vpU;
    const vpY =
      speed > 0.001
        ? h * (0.5 - liveForward.y / vz / (2 * tanHalfFov))
        : h * vpV;

    const rolling = (t - rollSince) / 3.4;
    if (rolling < 1 && !stop) {
      rollQuat.setFromAxisAngle(bow, T * rolling * rolling * (3 - 2 * rolling));
      model.quaternion.multiply(rollQuat);
    }

    // Once the hull fills the view there is no sky left to paint.
    const covered = z === 1 && active < 4 && aspect < 2;
    lean.lerp(stop || mode ? still : pointer, Math.min(1, dt * 2.2));
    const lit = fluid ? 0 : patrol(!mode && !z && !speed && !turn && loaded);
    key.intensity *= 1 + 1.5 * lit;
    if (!fluid && !covered) {
      sky(w, h, speed, distance, vpX, vpY, turn);
      if (passing === "nebula") ionCloud(w, h);
    }
    if (previous !== active) {
      entered = t;
      previous = active;
    }
    const arrived = z === 1 ? active : 0;
    if (arrived !== reported) {
      reported = arrived;
      onArrival(arrived);
    }
    if (!loaded) return;
    key.intensity *= 1 - 0.5 * u;
    rim.intensity = (3 - 2.1 * u) * (1 + 1.2 * lit);
    center
      .set(windows[active], 0, terminal ? 1.6043 : 1.642)
      .applyQuaternion(model.quaternion);
    let dist = Math.max(34, 18 / (m ? 0.52 : 0.32) / aspect);

    dist *= (1 + wide * (m ? 0.84 : 1.3)) * (1 - 0.14 * align);
    const sx0 = m ? 0.5 : 0.68,
      sy0 = m ? 0.638 : 0.493;
    vantage.home.set(-(sx0 - 0.5) * dist * 0.573 * aspect, (sy0 - 0.5) * dist * 0.573, dist);
    vantage.distance = dist;
    vantage.aspect = aspect;
    vantage.tangent = tanHalfFov;
    vantage.narrow = m;
    vantage.bow.set(1, 0, 0).applyQuaternion(cruiseQuat);
    let range = dist * Math.pow(near / dist, u);
    const nearPlane = Math.max(0.008, range * 0.095);
    if (cam.near !== nearPlane) {
      cam.near = nearPlane;
      cam.updateProjectionMatrix();
    }
    let sx = sx0,
      sy = sy0;
    if (terminal) {
      sx += (0.5 - sx) * u;
      sy += (0.5 - sy) * u;
    }
    let lock = 1 - (1 - u) ** 5;
    // The view leans with the pointer, which is what shows each room is deep.
    const look = !terminal && active ? u : 0,
      // Outside, the same lean swings the camera round the whole ship.
      orbit = (1 - u) ** 3 * range,
      drift = look * (0.021 * gaze.x + (stop ? 0 : 0.0045 * S(t * 0.41))) + orbit * 0.11 * lean.x,
      rise = look * (0.0115 * gaze.y + (stop ? 0 : 0.0022 * S(t * 0.33))) + orbit * 0.07 * lean.y;
    // Near a window, trade the off-centre camera for a lens shift. The window
    // stays put on the page while the view into the room becomes square-on.
    const shifted = terminal ? 0 : THREE.MathUtils.smoothstep(u, 0.35, 1);
    cam.setViewOffset(w, h, (0.5 - sx) * w * shifted, (0.5 - sy) * h * shifted, w, h);
    sx = 0.5 + (sx - 0.5) * (1 - shifted);
    sy = 0.5 + (sy - 0.5) * (1 - shifted);
    cam.position.set(
      center.x * lock - (sx - 0.5) * range * 0.573 * aspect,
      center.y * lock + (sy - 0.5) * range * 0.573,
      center.z * lock + range,
    );
    cam.position.x += drift;
    cam.position.y += rise;
    cam.rotation.set(-Math.atan2(rise, range), Math.atan2(drift, range), 0, "YXZ");

    for (const { craft, deck, age } of tenders) {
      const arriving = stop ? 1 : Math.min(1, Math.max(0, (t - age) / 16)),
        left = (1 - arriving) ** 3;
      craft.position.set(windows[deck] + 7 * left, 1.92 + 9 * left + 0.25 * (1 - arriving), -0.15 + 3.5 * left);
      craft.rotation.set(0.4 * left, 0.9 * left, -pi / 2 - 0.5 * left);
      craft.visible = !fluid;
    }
    const slabAge = t - slabSince;
    slab.visible = slabAge < 24 && !fluid && !z;
    if (slab.visible) {
      slab.rotation.y = 0.5 + slabAge * 0.03;
      slab.position.x = -9 + slabAge * 0.24;
    }

    for (const light of lights) {
      const size = Math.max(0.05, (range * 4.5) / h);
      light.scale.set(size, size * 0.68, 1);
      light.material.opacity = THREE.MathUtils.smoothstep(range, 1.5, 4);
    }
    let ready = terminal && mode === 4 && z === 1;
    const screenWidth = ready ? (0.1277 * h) / (0.573 * range) : 0;
    if (lastWidth !== screenWidth) {
      lastWidth = screenWidth;
      consoleSize(screenWidth, (screenWidth * 0.0828) / 0.1277);
    }
    if (fluid) {
      tide.uniforms.clock.value = t - arrival;
      tide.uniforms.ratio.value = aspect;
      renderer.render(tideScene, tideCam);
      renderer.autoClear = false;
      renderer.clearDepth();
    }
    const plumeAlpha = Math.max(0, 1 - u * 2.5);
    plumeGroup.visible = !fluid && plumeAlpha > 0.001;
    if (plumeGroup.visible) {
      const region = route.sector(),
        nextRegion = (region + 1) % rimColors.length;
      const amberWeight =
        region === 4 ? 1 - distance : nextRegion === 4 ? distance : 0;
      plumeUniforms.clock.value = t;
      plumeUniforms.color.value
        .copy(plumeBlue)
        .lerp(plumeAmber, amberWeight)
        .lerp(plumeWarp, speed * 0.65);
      plumeGroup.scale.set(
        1 + 0.35 * turn + 1.15 * speed,
        1 + 0.14 * speed,
        1 + 0.14 * speed,
      );
      const boost = 1 + 0.25 * turn + 0.65 * speed;
      for (const { material, baseOpacity } of plumeMaterials) {
        material.uniforms.opacity.value = Math.min(
          1,
          baseOpacity * plumeAlpha * boost,
        );
      }
      drive.material.color.copy(plumeUniforms.color.value);
    }
    drive.material.opacity =
      (1 - u) * Math.min(1, 0.64 + 0.2 * turn + 0.32 * speed);
    const driveSize = 3.7 * (1 + 0.15 * turn + 0.3 * speed);
    drive.scale.set(driveSize, driveSize, 1);
    model.updateMatrixWorld();
    toShip.value.copy(model.matrixWorld).invert();
    motes.visible = !fluid && !u && !stop;
    if (motes.visible) {
      const v = motes.material.uniforms;
      v.clock.value = t;
      v.dot.value = renderer.getPixelRatio();
      v.strength.value = 0.6 * (1 - Math.max(speed, turn));
      v.span.value.set(dist * 1.5, dist * 0.85, dist * 1.5);
    }
    traffic.show(!fluid && !covered && !speed);
    if (!fluid && !covered) {
      const region = route.sector(),
        lens = distance < 0.5 ? region : (region + 1) % 5;
      if (lens === 2 && bent !== 2) {
        const image = route.image(2);
        if (image) {
          worlds.setBackdrop(image);
          bent = 2;
        }
      }
      vanish.set((vpX / w) * 2 - 1, 1 - (vpY / h) * 2);
      renderer.clear();
      renderer.autoClear = false;
      worlds.render(renderer, {
        region, distance, time: t, aspect, narrow: m, height: cv.height / 2, vanish, lean, aurora: surge * 2.6, nova: passing === "supernova" ? t - start : null, frame: route.frame(lens, w, h, t),
      });
    }
    renderer.render(scene, cam);
    const inBay = active > 0 && active < 4 && range < 12;
    if (inBay) {
      prepare(active);
      const room = bay!;
      port.set(windows[active], 0, 1.642);
      room.follow(cam, model, port, metresPerUnit);
      room.step({ time: t, dt, still: stop, day, selected }, key.color);
      // Moving birds need fresh shadows; every other frame is enough.
      renderer.shadowMap.needsUpdate = stop || frames % 2 === 0;
      renderer.autoClear = false;
      renderer.clear(false, true, true);
      renderer.render(room.scene, room.camera);
    }
    renderer.autoClear = true;

    const label = inBay && z === 1 && selected ? bay!.anchor(selected) : null;
    if (label) showTag(selected, ((label.x + 1) * w) / 2, ((1 - label.y) * h) / 2);
    else if (!mode && !z && hovered && hovered < 4 && !fluid) {
      lights[hovered - 1].getWorldPosition(tagAt).project(cam);
      showTag(deckNames[hovered - 1], ((tagAt.x + 1) * w) / 2, ((1 - tagAt.y) * h) / 2);
    } else showTag(null);
  }

  function invalidate() {
    dirty = true;
    if (!disposed && !raf && !document.hidden)
      raf = requestAnimationFrame(frame);
  }
  let dirtyDay = false,
    lastWidth = 0,
    reported = 0,
    warping = false;
  const hitPoint = new THREE.Vector3();
  function pick(event: PointerEvent | MouseEvent) {
    if (mode || z || !loaded) return 0;
    const rect = space.getBoundingClientRect();
    let best = 0,
      distance = 18;
    lights.forEach((lamp, j) => {
      lamp.getWorldPosition(hitPoint).project(cam);
      const d = Math.hypot(
        rect.left + ((hitPoint.x + 1) * rect.width) / 2 - event.clientX,
        rect.top + ((1 - hitPoint.y) * rect.height) / 2 - event.clientY,
      );
      if (d < distance) {
        distance = d;
        best = j + 1;
      }
    });
    return best;
  }
  function exhibitAt(e: PointerEvent | MouseEvent) {
    if (z !== 1 || !active || active > 3 || !bay) return null;
    const rect = space.getBoundingClientRect();
    return bay.pick(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
  }
  /** What the ship has to say about whatever is under the pointer outside. */
  function outside(e: PointerEvent | MouseEvent): string | null {
    if (mode || z || fluid || !loaded) return null;
    const rect = space.getBoundingClientRect(),
      x = ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    const met = traffic.under(x, y, cam, aspect);
    if (met) {
      const notes = catalogue[met.kind].notes;
      return notes[met.index % notes.length] ?? null;
    }
    return route.moving() ? null : worlds.under(route.sector(), x, y, aspect, vantage.narrow);
  }
  space.onclick = (e) => {
    const deck = pick(e);
    if (deck) return visit(deck);
    const seen = outside(e);
    if (seen) return hooks.whisper(seen);
    const exhibit = exhibitAt(e);
    if (exhibit?.startsWith("egg:")) {
      const reply = bay?.room?.poke?.(exhibit);
      if (reply) hooks.whisper(reply);
      invalidate();
    } else if (exhibit) hooks.select(exhibit);
  };
  const steer = (e: PointerEvent) => {
    // Look around only over the ship; the controls should not move the view.
    if (e.target !== space) pointer.set(0, 0);
    else pointer.set((e.clientX / innerWidth) * 2 - 1.3, 1 - (e.clientY / innerHeight) * 2);
    if (stop) invalidate();
  };
  addEventListener("pointermove", steer, { passive: true });
  space.onpointermove = (e) => {
    hovered = pick(e);
    space.style.cursor = hovered || exhibitAt(e) || outside(e) ? "pointer" : "";
  };
  space.onpointerleave = () => (hovered = 0);
  const observer = new ResizeObserver(invalidate);
  observer.observe(cv);
  document.addEventListener("visibilitychange", invalidate);
  space.addEventListener("webglcontextlost", onError);
  function release(root: THREE.Object3D) {
    root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) obj.dispose();
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        for (const material of [obj.material].flat()) {
          material.map?.dispose();
          material.dispose();
        }
      }
    });
  }
  return {
    update(view: View) {
      if (view.fluid && !fluid) {
        arrival = t;
        end();
      }
      if (view.jumps !== jumps) {
        jumps = view.jumps;
        end();
        route.depart();
      }
      mode = view.mode;
      broad = view.broad;
      fluid = view.fluid;
      selected = view.selected;
      stop = view.paused;
      invalidate();
    },
    /** Build a room ahead of time, so opening it does not stutter. */
    prepare(deck: number) {
      if (!active) prepare(deck);
    },
    hover(deck: number) {
      hovered = deck;
      invalidate();
    },
    setFlock(names: string[]) {
      flock = names;
      aviary?.setFlock(names);
      invalidate();
    },
    setEncode(source: HTMLCanvasElement, output: HTMLCanvasElement, result: Encode) {
      encoded = [source, output, result];
      lab?.setEncode(...encoded);
      invalidate();
    },
    /** Ship time changed: refresh the light, and replant if the season has. */
    refresh(next: Season) {
      dirtyDay = true;
      if (next !== season) {
        season = next;
        if (glasshouse) {
          if (bay?.room === glasshouse) glasshouse.group.removeFromParent();
          glasshouse.dispose();
          glasshouse = undefined;
        }
      }
      invalidate();
    },
    dock(decks: number[]) {
      tender ??= loader
        .loadAsync(url.replace("meridian.glb", "tender.glb"))
        .then((g) => g.scene);
      void tender
        .then((craft) => {
          if (disposed) return release(craft);
          decks.forEach((deck, i) => {
            if (tenders.some((x) => x.deck === deck)) return;
            const holder = new THREE.Group();
            const copy = craft.clone();
            copy.scale.multiplyScalar(2.2 / metresPerUnit);
            holder.add(copy);
            model.add(holder);
            tenders.push({ craft: holder, deck, age: t + 2.5 + i * 5 });
          });
          invalidate();
        })
        // The ship is complete without its visitors.
        .catch(() => {});
    },
    /** Summon something by name. */
    summon: begin,
    monolith() {
      slabSince = t;
      invalidate();
    },
    roll() {
      rollSince = t;
      invalidate();
    },
    destroy() {
      disposed = true;
      removeEventListener("pointermove", steer);
      space.onpointerleave = null;
      for (const room of [aviary, lab, glasshouse]) {
        room?.group.removeFromParent();
        room?.dispose();
      }
      bay?.dispose();
      cancelAnimationFrame(raf);
      space.onclick = space.onpointermove = null;
      route.destroy();
      traffic.dispose();
      worlds.dispose();
      observer.disconnect();
      document.removeEventListener("visibilitychange", invalidate);
      space.removeEventListener("webglcontextlost", onError);
      release(scene);
      release(tideScene);
      studio.dispose();
      renderer.dispose();
    },
  };
}
