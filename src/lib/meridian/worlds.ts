import * as THREE from "three";
import { novaLight } from "./encounters";
import { catalogue } from "./events";

// One world hangs in each region. Every one is a single quad whose shader traces
// rays against real spheres, rings or a black hole, so edges stay sharp at any size.

const vertexShader = `
uniform float extent;
varying vec2 at;
void main() {
  at = position.xy * extent;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const common = `
precision highp float;
uniform float extent, clock, alpha, pixel;
uniform vec3 star;
varying vec2 at;
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
mat3 turnX(float a) { float s = sin(a), c = cos(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
mat3 turnY(float a) { float s = sin(a), c = cos(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
mat3 turnZ(float a) { float s = sin(a), c = cos(a); return mat3(c,s,0, -s,c,0, 0,0,1); }
vec3 develop(vec3 light) { return pow(1. - exp(-light * 1.25), vec3(1. / 2.2)); }
// Colour is written already multiplied by its coverage, as the page expects.
void emit(vec3 light, float cover) {
  vec3 c = develop(light);
  gl_FragColor = vec4(c, clamp(max(cover, max(c.r, max(c.g, c.b))), 0., 1.)) * alpha;
}
`;

/** A backlit gas giant. The rings and the globe shade each other. */
const giant = `
uniform float aurora;
const float squash = .902;
float ring(float r) {
  float d = smoothstep(1.235, 1.26, r) * .13;
  d += smoothstep(1.51, 1.54, r) * .72;
  d *= 1. - .93 * smoothstep(1.945, 1.955, r) * (1. - smoothstep(2.02, 2.03, r));
  d *= 1. - .3 * smoothstep(2.02, 2.03, r);
  d *= 1. - smoothstep(2.262, 2.27, r);
  d *= 1. - .85 * smoothstep(.011, .004, abs(r - 2.214));
  float fine = noise(vec3(r * 46., 3., 0.)) * .5 + noise(vec3(r * 118., 9., 0.)) * .32 * smoothstep(.02, .004, pixel) + .28;
  return d * mix(1., fine, .72);
}
void main() {
  mat3 lean = turnX(-.36) * turnZ(.42);
  vec3 o = lean * vec3(at, 8.), d = lean * vec3(0., 0., -1.), l = lean * star;
  vec3 oe = o / vec3(1., squash, 1.), de = d / vec3(1., squash, 1.);
  float a = dot(de, de), b = dot(oe, de), c = dot(oe, oe) - 1., disc = b * b - a * c;
  float near = 1e5; vec3 globe = vec3(0.); float solid = 0.;
  float miss = length(oe - de * b / a) - 1.;
  solid = smoothstep(pixel, -pixel, miss);
  if (solid > 0.) {
    near = (-b - sqrt(max(disc, 0.))) / a;
    vec3 h = o + d * near;
    vec3 n = normalize(h / vec3(1., squash * squash, 1.));
    float lat = h.y / squash;
    float lon = atan(h.z, h.x) + clock * .02;
    vec3 q = vec3(cos(lon), lat * 5., sin(lon));
    float swirl = fbm(q * 2.2) - .5;
    float band = noise(vec3(lat * 11. + swirl * .5, 1., 2.)) * .55 + noise(vec3(lat * 29. + swirl * .9, 4., 2.)) * .3 + .1;
    vec3 tone = mix(vec3(.46, .31, .17), vec3(.93, .77, .52), band);
    tone = mix(tone, vec3(.42, .46, .5), smoothstep(.72, 1., abs(lat)) * .6);
    float sun = dot(n, l), day = smoothstep(-.07, .34, sun) * max(.1, sun + .08);
    float s = -h.y / l.y;
    if (s > 0.) day *= 1. - .82 * ring(length((h + l * s).xz));
    float rim = 1. - abs(dot(n, d));
    globe = tone * day * 2.3;
    // Light scattered round the limb, and ringshine on the night side.
    globe += vec3(1., .68, .36) * pow(rim, 5.) * smoothstep(-.75, .35, sun) * .75;
    globe += tone * .011 * (.4 + .6 * smoothstep(.2, -.9, n.y * sign(l.y)));
    float oval = exp(-pow((acos(clamp(abs(lat), 0., 1.)) - .3 - .05 * (noise(vec3(lon * 3., clock * .6, 1.)) - .5)) * 17., 2.));
    globe += vec3(.25, 1., .62) * oval * aurora * (.4 + noise(vec3(lon * 9., clock * 1.6, 0.))) * 1.5;
  }
  float t = -o.y / d.y; vec3 p = o + d * t; float r = length(p.xz);
  float dust = r < 2.3 ? ring(r) : 0.; vec3 lit = vec3(0.);
  if (dust > 0.) {
    vec3 pe = p / vec3(1., squash, 1.), le = l / vec3(1., squash, 1.);
    float along = dot(pe, le);
    float gap = length(pe - le * along / dot(le, le));
    float shade = along < 0. ? smoothstep(.97, 1.03, gap) : 1.;
    float through = sign(l.y) == sign(-d.y) ? .85 : .3 + 1.1 * (1. - dust);
    lit = mix(vec3(.78, .62, .44), vec3(1., .9, .74), noise(vec3(r * 17., 0., 0.))) * shade * through * 1.1 + .012;
  }
  bool front = t < near;
  vec3 light = front ? mix(globe * solid, lit, dust) : mix(lit * dust, globe, solid);
  emit(light, solid + dust * (1. - solid));
}`;

/** Rock, ice or cooling lava, with relief lit from the local star. */
const rock = `
uniform vec3 low, high, air, heat;
uniform float relief, spin;
float land(vec3 p) {
  float h = fbm(p * 1.7) + .35 * fbm(p * 5.);
  // A few old impacts.
  for (int i = 0; i < 9; i++) {
    float k = float(i);
    vec3 c = normalize(vec3(hash(vec3(k, 1., 2.)), hash(vec3(k, 5., 3.)), hash(vec3(k, 7., 9.))) - .5);
    float w = .07 + .2 * hash(vec3(k, 3., 1.)), e = distance(p, c) / w;
    h += .13 * (smoothstep(.72, 1., e) * smoothstep(1.35, 1., e) - .8 * smoothstep(1., .55, e));
  }
  return h;
}
void main() {
  float r = length(at), solid = smoothstep(pixel, -pixel, r - 1.);
  vec3 light = vec3(0.);
  if (solid > 0.) {
    vec3 n = vec3(at, sqrt(max(0., 1. - r * r)));
    mat3 turn = turnY(clock * spin) * turnZ(.3);
    vec3 p = turn * n, l = turn * star;
    float h = land(p), e = .012;
    vec3 slope = vec3(land(p + vec3(e,0,0)), land(p + vec3(0,e,0)), land(p + vec3(0,0,e))) - h;
    vec3 bump = normalize(p - (slope - p * dot(slope, p)) / e * relief);
    float sun = dot(bump, l), day = max(0., sun) * smoothstep(-.12, .12, dot(p, l));
    light = mix(low, high, smoothstep(.45, .95, h)) * day * 2.1;
    float crack = 1. - smoothstep(0., .034, abs(fbm(p * 3.1 + 4.) - .5));
    float pool = smoothstep(.56, .44, h) * .45;
    light += heat * (crack * crack * 1.7 + pool * pow(fbm(p * 11. + clock * .02), 2.) * 2.) * (.12 + 1.1 * pow(noise(p * 2.3 + clock * .04), 2.)) * (1. - .75 * day);
    light += air * pow(1. - n.z, 3.5) * smoothstep(-.55, .5, dot(n, star)) * 1.1;
  }
  float halo = exp(-max(0., r - 1.) * 34.) * (1. - solid) * smoothstep(-.35, .75, dot(vec3(at / max(r, .01), 0.), star));
  light = light * solid + air * halo * .6;
  emit(light, solid + halo * dot(air, vec3(.4)));
}`;

/** Bends light with the usual Schwarzschild shortcut. The nebula behind bends too. */
const hole = `
uniform sampler2D backdrop;
uniform vec4 frame;
uniform vec2 centre, view;
uniform float ready;
vec3 behind(vec2 p) {
  vec2 screen = (centre + p * view.x / vec2(view.y, 1.)) * .5 + .5;
  vec2 uv = (vec2(screen.x, 1. - screen.y) - frame.xy) / frame.zw;
  uv = 1. - abs(1. - mod(uv, 2.));
  return texture2D(backdrop, vec2(uv.x, 1. - uv.y)).rgb;
}
void main() {
  float b = length(at), edge = smoothstep(extent, extent * .72, b);
  if (edge <= 0.) discard;
  vec3 axis = normalize(vec3(-.22, 1., .2));
  vec3 e1 = normalize(cross(axis, vec3(0., 0., 1.))), e2 = cross(axis, e1);
  vec3 p = vec3(at, 11.), v = vec3(0., 0., -1.);
  vec3 h = cross(p, v); float h2 = dot(h, h);
  vec3 glow = vec3(0.); float clear = 1.; bool caught = false;
  for (int i = 0; i < 96; i++) {
    float r2 = dot(p, p), r = sqrt(r2);
    if (r < 1.) { caught = true; break; }
    if (r > 11.6 && dot(p, v) > 0.) break;
    float ds = clamp(r * .16, .06, 1.4);
    v += -1.5 * h2 * p / (r2 * r2 * r) * ds;
    vec3 q = p + v * ds;
    float s0 = dot(p, axis), s1 = dot(q, axis);
    if (s0 * s1 < 0. && clear > .02) {
      vec3 x = mix(p, q, s0 / (s0 - s1)); float rad = length(x);
      if (rad > 2.5 && rad < 7.4) {
        float phi = atan(dot(x, e2), dot(x, e1)), w = 2.1 / pow(rad, 1.5);
        float swirl = phi - clock * w * .9;
        float streak = fbm(vec3(rad * 3.6, cos(swirl) * 1.7, sin(swirl) * 1.7)) * .9 + noise(vec3(rad * 15., cos(swirl) * 2., sin(swirl) * 2.)) * .4;
        float dense = smoothstep(2.5, 3., rad) * smoothstep(7.4, 4.4, rad) * smoothstep(.22, .85, streak);
        // The side turning towards us is brighter.
        vec3 travel = normalize(cross(axis, x));
        float beam = pow(1. / (1. + .52 * dot(travel, normalize(v))), 3.);
        float hot = pow(2.9 / rad, 1.9);
        glow += clear * dense * beam * hot * mix(vec3(1., .3, .1), vec3(1., .8, .58), clamp(hot * beam * .62, 0., 1.)) * 2.4;
        clear *= 1. - dense * .82;
      }
    }
    p = q;
  }
  vec3 sky = vec3(0.);
  if (!caught) {
    vec2 bent = p.xy + v.xy / max(.22, -v.z) * 9.;
    sky = behind(mix(at, bent, smoothstep(extent * .95, extent * .4, b))) * step(.02, -v.z);
  }
  float hidden = ready * edge;
  vec3 lit = develop(glow);
  float cover = caught ? 1. : max(hidden, 1. - clear);
  vec3 colour = sky * clear * hidden + lit * edge;
  gl_FragColor = vec4(colour, cover * (caught ? edge : 1.)) * alpha;
}`;

/** A spinning neutron star. Its beams sweep round like a lighthouse. */
const pulsar = `
float cone(vec2 dir, float facing) {
  float along = dot(at, dir), side = abs(dot(at, vec2(-dir.y, dir.x)));
  float reach = length(dir) + .001; along /= reach; side /= reach;
  if (along < 0.) return 0.;
  float width = .012 + along * .055;
  return exp(-pow(side / width, 2.)) * exp(-along * 1.15 / reach) * smoothstep(0., .05, along) * (.55 + .45 * facing) * reach;
}
void main() {
  float r = length(at), turn = clock * 1.35;
  mat3 lean = turnZ(-.5) * turnX(.5);
  vec3 beam = lean * vec3(sin(turn) * .72, .69, cos(turn) * .72);
  float flash = pow(max(0., beam.z), 18.), away = pow(max(0., -beam.z), 18.);
  vec3 light = vec3(.55, .85, 1.) * (cone(beam.xy, beam.z) + cone(-beam.xy, -beam.z)) * 2.4;
  light += vec3(.9, .97, 1.) * (exp(-r * r * 9000.) * 4. + (.0014 + .0034 * (flash + away)) / (r * r + .0011));
  // A faint torus of wind round the equator.
  vec3 pole = lean * vec3(0., 1., 0.);
  vec2 q = vec2(dot(at, normalize(vec2(-pole.y, pole.x))), dot(at, normalize(pole.xy)) / max(.2, abs(pole.z)));
  float ripple = length(q) - .34 - .02 * sin(clock * .5);
  light += vec3(.2, .62, .8) * (exp(-pow(ripple * 15., 2.)) * .22 + exp(-pow((length(q) - .57) * 11., 2.)) * .1) * (.6 + .5 * noise(vec3(q * 9., clock * .3)));
  light *= smoothstep(extent, extent * .55, r);
  emit(light, 0.);
}`;

/** A star dying far behind everything else. */
const nova = `
uniform float age, light, fade;
float cloud(vec2 q) { return noise(vec3(q, 1.)) * .5 + noise(vec3(q * 2.1, 7.)) * .28 + noise(vec3(q * 4.3, 3.)) * .15 + noise(vec3(q * 8.7, 5.)) * .08; }
void main() {
  float r = length(at), a = atan(at.y, at.x);
  vec3 c = vec3(1., .96, .9) * light * (.0021 / (r * r + .0007) + .0011 / (abs(at.y) + .003) * exp(-abs(at.x) * 3.4) + .0009 / (abs(at.x) + .003) * exp(-abs(at.y) * 5.));
  float size = .02 + .34 * (1. - exp(-max(0., age - 3.4) * .085));
  // Uneven gas around the old star lets some sides run further than others.
  float lean = noise(vec3(cos(a) * 1.3, sin(a) * 1.3, 4.)) - .5;
  vec2 q = at / size;
  float warp = cloud(q * 1.6 + 5.) - .5;
  float shell = r / size * (1. - lean * .55) + warp * .5;
  float thread = pow(1. - abs(2. * cloud(q * 3.4 + warp * 3.) - 1.), 9.);
  float fine = pow(1. - abs(2. * cloud(q * 7. - warp * 2. + 9.) - 1.), 7.);
  float skin = exp(-pow((shell - .9) * 5.5, 2.)), inside = smoothstep(1., .15, shell);
  float patchy = smoothstep(.25, .75, cloud(q * 1.1 + 11.));
  float on = smoothstep(3.4, 7., age) * fade * .8;
  c += on * (vec3(.3, .66, 1.) * skin * (.08 + .7 * fine + .5 * thread) * (.25 + patchy) + vec3(1., .42, .22) * inside * (.7 * thread + .3 * fine) * (1.2 - patchy) + vec3(.5, .3, .6) * inside * .05);
  emit(c * smoothstep(1., .6, r), 0.);
}`;
/** Clear sky in each region, where a new star would be seen. */
const clearSky: [number, number][] = [[0.52, 0.66], [0.26, 0.62], [0.62, 0.7], [-0.02, 0.52], [0.72, 0.52]];

type Placing = {
  /** Centre and radius on wide and narrow pages: -1 to 1 across and up, radius in half heights. */
  wide: [number, number, number];
  narrow: [number, number, number];
};
type Body = Placing & { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; region: number; drift: number; note: string };
type Sight = {
  region: number;
  distance: number;
  time: number;
  aspect: number;
  narrow: boolean;
  height: number;
  /** Vanishing point of a warp, and how far the pointer leans. */
  vanish: THREE.Vector2;
  lean: THREE.Vector2;
  aurora: number;
  /** Seconds since a supernova was first seen, if there is one. */
  nova: number | null;
  frame: [number, number, number, number] | null;
};
const smooth = THREE.MathUtils.smoothstep;

export function createWorlds() {
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10),
    square = new THREE.PlaneGeometry(2, 2);
  function body(note: string, region: number, drift: number, extent: number, shader: string, star: [number, number, number], placing: Placing, extra: Record<string, THREE.IUniform> = {}): Body {
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader: common + shader,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        extent: { value: extent },
        clock: { value: 0 },
        alpha: { value: 1 },
        pixel: { value: 0.01 },
        star: { value: new THREE.Vector3(...star).normalize() },
        ...extra,
      },
    });
    const mesh = new THREE.Mesh(square, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = drift;
    scene.add(mesh);
    return { mesh, region, drift, note, ...placing };
  }
  const tone = (hex: number) => ({ value: new THREE.Color(hex) });
  const stone = (low: number, high: number, air: number, heat: number, relief: number, spin: number) => ({
    low: tone(low), high: tone(high), air: tone(air), heat: tone(heat), relief: { value: relief }, spin: { value: spin },
  });
  const backdrop = new THREE.Texture();
  const bodies = [
    body("Saturn, seen from the far side. Few get this view.", 0, 1, 2.35, giant, [0.86, -0.16, -0.36], { wide: [0.1, 0.36, 0.36], narrow: [0.32, 0.2, 0.2] }, { aurora: { value: 0 } }),
    body("Titan. It rains methane there. Bring a coat.", 0, 2.2, 1.35, rock, [0.86, 0.1, -0.2], { wide: [-0.3, 0.62, 0.032], narrow: [-0.35, 0.05, 0.02] }, stone(0xb06a24, 0xd99b4e, 0xe89a45, 0x000000, 0.004, 0.01)),
    body("Still cooling. Try again in a billion years.", 1, 1.3, 1.35, rock, [-0.55, 0.62, 0.16], { wide: [0.86, 0.72, 0.42], narrow: [0.86, 0.16, 0.24] }, stone(0x1c1614, 0x5a4a42, 0x4c86d8, 0xff5a14, 0.02, 0.006)),
    body("Umbra. Nothing leaves, and the reviews are missing.", 2, 1, 9, hole, [0, 0, 1], { wide: [0.02, 0.4, 0.062], narrow: [0.2, 0.12, 0.034] }, {
      backdrop: { value: backdrop }, frame: { value: new THREE.Vector4(0, 0, 1, 1) }, centre: { value: new THREE.Vector2() }, view: { value: new THREE.Vector2(1, 1) }, ready: { value: 0 },
    }),
    body("A dead star the size of a city, still keeping time.", 3, 1, 1.6, pulsar, [0, 0, 1], { wide: [0.62, 0.42, 0.62], narrow: [0.5, 0.14, 0.4] }),
    body("No star of its own. It wandered off long ago.", 4, 1.2, 1.35, rock, [0.55, 0.72, -0.12], { wide: [0.02, 0.42, 0.34], narrow: [0.4, 0.14, 0.2] }, stone(0x27455c, 0xb9d9e6, 0x5cc6e8, 0x000000, 0.013, 0.008)),
    body("A moon that decided to come along.", 4, 2, 1.35, rock, [0.55, 0.72, 0.12], { wide: [0.36, 0.72, 0.04], narrow: [-0.05, 0.26, 0.026] }, stone(0x2a2b2e, 0x77787a, 0x000000, 0x000000, 0.03, 0.02)),
  ];
  const star = body("", -1, 0.3, 1, nova, [0, 0, 1], { wide: [0, 0, 0.72], narrow: [-0.4, 0.2, 0.42] }, { age: { value: 0 }, light: { value: 0 }, fade: { value: 1 } });
  const at = new THREE.Vector2(),
    lensing = bodies[3];

  return {
    /** The nebula image that the black hole bends. */
    setBackdrop(image: HTMLImageElement) {
      backdrop.image = image;
      backdrop.needsUpdate = true;
      lensing.mesh.material.uniforms.ready.value = 1;
    },
    /** What the ship says about a world under the pointer, if there is one. */
    under(region: number, x: number, y: number, aspect: number, narrow: boolean): string | null {
      const [sx, sy] = narrow ? star.narrow : clearSky[region];
      if (star.mesh.visible && Math.hypot((x - sx) * aspect, y - sy) < 0.14) return catalogue.supernova.notes[0];
      for (const b of bodies) {
        if (b.region !== region) continue;
        const [bx, by, r] = narrow ? b.narrow : b.wide;
        if (Math.hypot((x - bx) * aspect, y - by) < Math.max(0.045, b === lensing ? r * 4 : r)) return b.note;
      }
      return null;
    },
    render(renderer: THREE.WebGLRenderer, s: Sight) {
      camera.left = -s.aspect;
      camera.right = s.aspect;
      camera.updateProjectionMatrix();
      const next = (s.region + 1) % 5;
      star.mesh.visible = s.nova !== null;
      if (s.nova !== null) {
        const [x, y] = s.narrow ? star.narrow : clearSky[s.region],
          size = s.narrow ? star.narrow[2] : star.wide[2],
          u = star.mesh.material.uniforms;
        u.age.value = s.nova;
        u.light.value = novaLight(s.nova);
        u.fade.value = 1 - smooth(s.nova, 21, 29.5);
        star.mesh.position.set((x - s.lean.x * 0.004) * s.aspect, y - s.lean.y * 0.004, 0);
        star.mesh.scale.setScalar(size);
      }
      for (const b of bodies) {
        const [x, y, r] = s.narrow ? b.narrow : b.wide;
        at.set(x - s.lean.x * 0.012 * b.drift, y - s.lean.y * 0.014 * b.drift);
        let size = r,
          alpha = 0;
        if (b.region === s.region && s.distance < 0.5) {
          // Left behind: it swells and slides past us.
          const k = s.distance / 0.5;
          alpha = 1 - smooth(k, 0.55, 1);
          size *= 1 + 7 * k ** 3;
          at.lerp(s.vanish, -4 * k ** 3);
        } else if (b.region === next && s.distance >= 0.5) {
          const k = 1 - (1 - (s.distance - 0.5) / 0.5) ** 3;
          alpha = smooth(k, 0.1, 0.8);
          size *= k;
          at.lerp(s.vanish, 1 - k);
        }
        b.mesh.visible = alpha > 0.002 && size > 0.002;
        if (!b.mesh.visible) continue;
        const u = b.mesh.material.uniforms;
        u.alpha.value = alpha;
        u.clock.value = s.time;
        u.pixel.value = 1.6 / (size * s.height);
        if (u.aurora) u.aurora.value = 0.22 + s.aurora;
        if (b === lensing) {
          u.centre.value.copy(at);
          u.view.value.set(size, s.aspect);
          if (s.frame) u.frame.value.set(...s.frame);
        }
        b.mesh.position.set(at.x * s.aspect, at.y, 0);
        b.mesh.scale.setScalar(size * u.extent.value);
      }
      renderer.render(scene, camera);
    },
    dispose() {
      square.dispose();
      backdrop.dispose();
      for (const b of [star, ...bodies]) b.mesh.material.dispose();
    },
  };
}
