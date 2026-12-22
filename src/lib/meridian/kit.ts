// Shared modelling helpers for the metre-scale rooms.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Random = () => number;
export function seeded(seed: number): Random {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function sheet(w: number, h: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d")!;
}
export function texture(ctx: CanvasRenderingContext2D, colour = true) {
  const map = new THREE.CanvasTexture(ctx.canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** Tileable value noise, 0 to 1. */
export function noiseField(seed: number, size = 64) {
  const r = seeded(seed);
  const cells = Float32Array.from({ length: size * size }, r);
  const at = (x: number, y: number) =>
    cells[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  return (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y);
    const a = smooth(0, 1, x - i),
      b = smooth(0, 1, y - j);
    return mix(
      mix(at(i, j), at(i + 1, j), a),
      mix(at(i, j + 1), at(i + 1, j + 1), a),
      b,
    );
  };
}

/** Bake a texture from a per-pixel function returning a 0-255 grey or RGB. */
export function bake(
  w: number,
  h: number,
  shade: (u: number, v: number) => number | [number, number, number],
  colour = true,
) {
  const ctx = sheet(w, h),
    image = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = shade(x / w, y / h);
      const [r, g, b] = typeof c === "number" ? [c, c, c] : c;
      image.data.set([r, g, b, 255], 4 * (y * w + x));
    }
  ctx.putImageData(image, 0, 0);
  return texture(ctx, colour);
}

/** Give a geometry one flat vertex colour so differently coloured parts merge. */
export function tint(
  geometry: THREE.BufferGeometry,
  color: THREE.ColorRepresentation,
) {
  const c = new THREE.Color(color),
    n = geometry.attributes.position.count,
    data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(data, i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(data, 3));
  return geometry;
}
export function merged(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const result = mergeGeometries(flat);
  if (!result) throw new Error("Incompatible geometry");
  for (const g of new Set([...parts, ...flat])) g.dispose();
  return result;
}

/** A tapering limb through the given points, with bark-like irregularity. */
export function limb(
  points: THREE.Vector3[],
  from: number,
  to: number,
  random: Random,
  sides = 9,
) {
  const curve = new THREE.CatmullRomCurve3(points),
    steps = Math.max(6, points.length * 6);
  const g = new THREE.TubeGeometry(curve, steps, 1, sides, false);
  const p = g.attributes.position,
    c = new THREE.Vector3(),
    v = new THREE.Vector3();
  const lumps = Array.from({ length: sides }, () => 0.86 + random() * 0.28);
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, c);
    const radius = mix(from, to, i / steps) * (0.93 + random() * 0.14);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      v.fromBufferAttribute(p, k).sub(c);
      v.multiplyScalar(radius * lumps[j % sides]).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** A unit leaf pointing along +Y, folded along its midrib and arched back. */
export function leaf(width = 0.42, arch = 0.22, tip = 1.5) {
  const steps = 5,
    pos: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      w = (width / 2) * Math.sin(Math.PI * Math.pow(t, 1 / tip)) + 0.004,
      z = -arch * t * t;
    for (const s of [-1, 0, 1]) {
      pos.push(s * w, t, z + Math.abs(s) * w * 0.35);
      uv.push((s + 1) / 2, t);
    }
    if (i < steps)
      for (const s of [0, 1]) {
        const a = i * 3 + s;
        index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Collects placements, then builds one instanced mesh. */
export class Scatter {
  private items: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  private helper = new THREE.Object3D();
  add(
    at: THREE.Vector3,
    direction: THREE.Vector3,
    size: number,
    roll: number,
    color: THREE.Color,
    girth = 1,
  ) {
    const o = this.helper;
    o.position.copy(at);
    o.quaternion.setFromUnitVectors(
      THREE.Object3D.DEFAULT_UP,
      direction.clone().normalize(),
    );
    o.rotateY(roll);
    o.scale.set(size * girth, size, size * girth);
    o.updateMatrix();
    this.items.push({ m: o.matrix.clone(), c: color.clone() });
  }
  build(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(
      geometry,
      material,
      Math.max(1, this.items.length),
    );
    mesh.count = this.items.length;
    this.items.forEach(({ m, c }, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/** Foliage material: two-sided, slightly translucent, gently moving. */
export function foliage(
  wind: { value: number },
  options: THREE.MeshStandardMaterialParameters = {},
) {
  const material = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    roughness: 0.62,
    ...options,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader = "uniform float wind;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
#ifdef USE_INSTANCING
float phase = instanceMatrix[3].x * 5.0 + instanceMatrix[3].y * 7.0;
transformed.x += sin(wind * 1.3 + phase) * 0.055 * position.y;
transformed.z += cos(wind * 0.9 + phase * 1.7) * 0.05 * position.y;
#endif`,
    );
    // Let a little light through from behind, as thin leaves do.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * 0.085;`,
    );
  };
  return material;
}

export function release(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
    if (o instanceof THREE.InstancedMesh) o.dispose();
    o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.Material[]) {
      for (const value of Object.values(m))
        if (value instanceof THREE.Texture) value.dispose();
      m.dispose();
    }
  });
}
