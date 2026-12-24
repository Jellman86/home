// An encoding suite. The wall shows a frame your browser has just re-encoded.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Encode } from "../encode";
import { merged, mix, release, seeded, sheet, texture, tint } from "./kit";
import type { Room } from "./room";

export function createLab(): Room & { setEncode(source: HTMLCanvasElement, output: HTMLCanvasElement, result: Encode): void } {
  const group = new THREE.Group(),
    random = seeded(830);
  const parts: THREE.BufferGeometry[] = [],
    lights: THREE.BufferGeometry[] = [];
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, colour: number, r = 0.006) =>
    parts.push(tint(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3)).translate(x, y, z), colour));

  // Raised floor, ribbed walls and a cable tray overhead.
  for (let i = -5; i <= 5; i++)
    for (let j = 0; j < 18; j++) box(i * 0.42, -0.84, -0.3 - j * 0.42, 0.412, 0.04, 0.412, (i + j) % 2 ? 0x32383e : 0x2c3238);
  for (let i = -5; i <= 5; i++) box(i * 0.36, 0.2, -7.6, 0.345, 2.3, 0.05, 0x39434c, 0.012);
  for (let i = 0; i < 11; i++) {
    box(0, 0.93, -0.7 - i * 0.62, 4, 0.05, 0.09, 0x3a4046);
    box(0, 1.02, -0.4 - i * 0.62, 4, 0.02, 0.56, 0x1b2025);
  }
  for (let i = 0; i < 9; i++) {
    const z = -1.5 + i * 0.021;
    parts.push(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-2, -0.9, 0, 0.9, 2].map((x) => new THREE.Vector3(x, 0.84 - random() * 0.035, z))), 40, 0.009, 7), [0x1d2126, 0x2f4d63, 0x8a4a26][i % 3]));
  }

  // Server racks flank the wall; each unit has vents and a status row.
  const lamp = (x: number, y: number, z: number, w: number, h: number, colour: number, d = 0.004) =>
    lights.push(tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), colour));
  // They face a central aisle that runs back behind the display.
  for (const s of [-1, 1])
    for (let j = 0; j < 10; j++) {
      const z = -1.42 - j * 0.62,
        face = s * 0.98;
      box(s * 1.3, 0, z, 0.62, 1.66, 0.57, 0x171b20, 0.012);
      for (const e of [-1, 1]) box(face, 0, z + e * 0.27, 0.02, 1.62, 0.022, 0x596067);
      for (let k = 0; k < 17; k++) {
        const y = -0.75 + k * 0.093;
        box(face, y, z, 0.024, 0.083, 0.5, random() < 0.3 ? 0x3c434b : 0x2a3037, 0.004);
        if (j < 5) for (let v = 0; v < 9; v++) box(face - s * 0.013, y, z - 0.2 + v * 0.024, 0.004, 0.05, 0.01, 0x0b0d10, 0.001);
        for (let v = 0; v < 3; v++) if (random() < 0.8) lamp(face - s * 0.014, y + 0.016, z + 0.08 + v * 0.032, 0.004, 0.008, random() < 0.2 ? 0xffb45e : 0x74d0ff, 0.014);
        if (random() < 0.4) lamp(face - s * 0.014, y - 0.018, z + 0.112, 0.004, 0.005, 0x3f86b0, 0.075);
      }
    }
  for (let j = 0; j < 6; j++) lamp(0, 0.9, -1.1 - j * 1.1, 0.5, 0.012, 0xcfeaff, 0.05);
  for (const s of [-1, 1]) lamp(s * 0.93, -0.812, -4.2, 0.012, 0.006, 0x4fb4e8, 6);
  box(0, 0, -7.54, 0.86, 1.7, 0.05, 0x59646d, 0.03);
  lamp(0, 0.28, -7.51, 0.3, 0.3, 0xffcf94, 0.01);

  // Operator's desk: sloped keys, a jog wheel and two small monitors.
  box(0, -0.42, -0.98, 1.62, 0.04, 0.42, 0x3d434a, 0.014);
  box(0, -0.62, -1.1, 1.44, 0.38, 0.1, 0x23282e);
  for (const s of [-1, 1]) box(s * 0.76, -0.62, -0.98, 0.05, 0.4, 0.38, 0x2b3137);
  const keys: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++)
    for (let j = 0; j < 5; j++) {
      const g = new RoundedBoxGeometry(0.0165, 0.01, 0.0165, 2, 0.003);
      const accent = (i > 22 && j < 2) || (i === 0 && j === 0);
      keys.push(tint(g.translate((i - 12.5) * 0.0202, 0.012, (j - 2) * 0.0202), accent ? 0xb35c2b : (i % 7 === 0 ? 0x747b82 : 0xb9bab3)));
    }
  keys.push(tint(new RoundedBoxGeometry(0.56, 0.016, 0.13, 2, 0.006), 0x1a1e23));
  parts.push(merged(keys).rotateX(0.16).translate(-0.02, -0.385, -0.87));
  parts.push(tint(new THREE.CylinderGeometry(0.047, 0.052, 0.022, 40).rotateX(0.16).translate(0.38, -0.386, -0.87), 0x8b9298));
  parts.push(tint(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 16).translate(0.4, -0.373, -0.85), 0x24282d));
  for (let i = 0; i < 5; i++) {
    box(0.5 + i * 0.043, -0.394, -0.86, 0.007, 0.008, 0.13, 0x0c0e11, 0.002);
    box(0.5 + i * 0.043, -0.384, -0.9 + random() * 0.08, 0.021, 0.018, 0.013, 0xc7c8c1, 0.004);
  }
  // Someone works here.
  parts.push(tint(new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.034, 0.006], [0.035, 0.083], [0.032, 0.083], [0.031, 0.012], [0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y)), 32).translate(-0.53, -0.4, -0.88), 0xb7bdb8));
  parts.push(tint(new THREE.TorusGeometry(0.021, 0.0045, 8, 20, 4).rotateZ(-2).translate(-0.565, -0.356, -0.88), 0xb7bdb8));
  parts.push(tint(new THREE.CylinderGeometry(0.0305, 0.0305, 0.002, 24).translate(-0.53, -0.334, -0.88), 0x2b1a10));

  // Wall display surround and monitor bodies.
  box(0, 0.2, -1.94, 1.3, 0.75, 0.045, 0x0d1013, 0.016);
  for (const s of [-1, 1]) box(s * 0.4, 0.75, -1.95, 0.02, 0.4, 0.02, 0x59616a);
  for (const s of [-1, 1]) {
    parts.push(tint(new RoundedBoxGeometry(0.4, 0.24, 0.024, 3, 0.01).rotateX(-0.12).rotateY(-s * 0.3).translate(s * 0.5, -0.235, -1.1), 0x101317));
    box(s * 0.5, -0.38, -1.12, 0.03, 0.08, 0.03, 0x4a5057);
  }
  const body = new THREE.Mesh(merged(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.38 }));
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  const leds = new THREE.MeshBasicMaterial({ vertexColors: true });
  group.add(new THREE.Mesh(merged(lights), leds));

  const blank = texture(sheet(16, 9)),
    before = { value: blank as THREE.Texture },
    after = { value: blank as THREE.Texture },
    split = { value: 0.5 };
  const plain = "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.6975),
    new THREE.ShaderMaterial({
      uniforms: { before, after, split },
      vertexShader: plain,
      fragmentShader: `varying vec2 v;uniform sampler2D before,after;uniform float split;
void main(){
  vec3 c=v.x<split?texture2D(before,v).rgb:texture2D(after,v).rgb;
  float line=smoothstep(.0026,.0012,abs(v.x-split));
  float halo=exp(-abs(v.x-split)*60.)*.2;
  c=mix(c,vec3(1.,.82,.56),line)+vec3(1.,.72,.4)*halo;
  gl_FragColor=vec4(c*1.12,1.);
  #include <colorspace_fragment>
}`,
    }),
  );
  wall.position.set(0, 0.2, -1.916);
  group.add(wall);
  const monitor = (side: number, material: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.376, 0.2115).translate(0, 0, 0.0135).rotateX(-0.12).rotateY(-side * 0.3), material);
    m.position.set(side * 0.5, -0.235, -1.1);
    group.add(m);
  };
  // Left monitor: the amplified difference between the two frames.
  monitor(-1, new THREE.ShaderMaterial({
    uniforms: { before, after },
    vertexShader: plain,
    fragmentShader: `varying vec2 v;uniform sampler2D before,after;
void main(){
  float d=clamp(length(texture2D(before,v).rgb-texture2D(after,v).rgb)*14.,0.,1.);
  vec3 c=mix(vec3(.004,.018,.035),vec3(.04,.38,.55),smoothstep(0.,.45,d));
  c=mix(c,vec3(1.,.62,.2),smoothstep(.4,1.,d));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`,
  }));
  const report = sheet(640, 360),
    reportMap = texture(report);
  monitor(1, new THREE.MeshBasicMaterial({ map: reportMap, toneMapped: false }));

  const row = (label: string, value: string, y: number, colour = "#dfe9ee") => {
    report.fillStyle = "#6f8c9c";
    report.font = '500 26px "JetBrains Mono", monospace';
    report.fillText(label, 34, y);
    report.fillStyle = colour;
    report.font = '600 34px "JetBrains Mono", monospace';
    report.fillText(value, 270, y);
  };
  let sips = 0;
  const owned: THREE.Texture[] = [];
  return {
    title: "Media lab",
    group,
    exhibits: () => [{ id: "egg:mug", at: () => new THREE.Vector3(-0.53, -0.36, -0.88), radius: 0.06 }],
    poke: () => (++sips === 1 ? "Tea. Earl Grey. Lukewarm." : sips === 2 ? "Still lukewarm. The replicator is on the snag list." : "The mug says World's Okayest Chief Engineer."),
    setEncode(source, output, result) {
      for (const map of owned.splice(0)) map.dispose();
      for (const [slot, canvas] of [[before, source], [after, output]] as const) {
        const map = texture(canvas.getContext("2d")!);
        map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
        slot.value = map;
        owned.push(map);
      }
      report.fillStyle = "#04090d";
      report.fillRect(0, 0, 640, 360);
      row("ORIGINAL", Math.round(result.before / 1024) + " KB", 70);
      row("ENCODED", Math.round(result.after / 1024) + " KB", 128);
      row("MATCH", result.psnr.toFixed(1) + " dB", 186);
      report.fillStyle = "#173241";
      report.fillRect(34, 222, 572, 14);
      report.fillStyle = "#74d0ff";
      report.fillRect(34, 222, 572 * Math.min(1, result.after / result.before), 14);
      row("CHECK", result.kept ? "PASSED" : "KEEP ORIGINAL", 300, result.kept ? "#8ce0a6" : "#ffb45e");
      reportMap.needsUpdate = true;
    },
    mood: (day) => ({
      sun: { color: 0xffe2bd, intensity: mix(3.4, 5, day), at: [-0.5, 1.5, -0.55], aim: [0.1, -0.5, -1.15] },
      fill: { color: 0x7fc8ff, intensity: 0.5, at: [0, 0.2, -1.6] },
      back: { color: 0x9fd4ff, intensity: 3.4, at: [0, 0.6, -3.6] },
      sky: 0x86a7c0,
      ground: 0x22262b,
      ambient: 0.32,
    }),
    step({ time, still }) {
      split.value = still ? 0.5 : 0.5 + 0.38 * Math.sin(time * 0.42);
    },
    dispose() {
      for (const map of owned) map.dispose();
      release(group);
    },
  };
}
